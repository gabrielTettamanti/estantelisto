package handlers

import (
	"strconv"
	"time"

	"backend/internal/database"
	"backend/internal/models"

	"github.com/gofiber/fiber/v2"
)

type kpi struct {
	TotalProducts      int64   `json:"total_products"`
	TotalStockUnits    int64   `json:"total_stock_units"`
	StockValueCost     float64 `json:"stock_value_cost"`
	StockValueRetail   float64 `json:"stock_value_retail"`
	SalesCount         int64   `json:"sales_count"`
	SalesRevenue       float64 `json:"sales_revenue"`
	SalesCogs          float64 `json:"sales_cogs"`
	SalesProfit        float64 `json:"sales_profit"`
	PurchasesCount     int64   `json:"purchases_count"`
	PurchasesCost      float64 `json:"purchases_cost"`
	RangeDays          int     `json:"range_days"`
}

type seriesPoint struct {
	Date    string  `json:"date"`
	Sales   int64   `json:"sales"`
	Revenue float64 `json:"revenue"`
	Profit  float64 `json:"profit"`
}

type topProductRow struct {
	ProductID    string  `json:"product_id"`
	ProductName  string  `json:"product_name"`
	UnitsSold    int64   `json:"units_sold"`
	Revenue      float64 `json:"revenue"`
	Profit       float64 `json:"profit"`
}

type lowStockRow struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Code     string `json:"code"`
	Quantity int    `json:"quantity"`
}

type dashboardResponse struct {
	Kpi             kpi               `json:"kpi"`
	Series          []seriesPoint     `json:"series"`
	TopProducts     []topProductRow   `json:"top_products"`
	RecentMoves     []models.Movement `json:"recent_movements"`
	LowStock        []lowStockRow     `json:"low_stock"`
	LowStockMax     int               `json:"low_stock_threshold"`
}

// Dashboard aggregates everything in one payload to keep the UI snappy.
// ?range=30 (default) - days back to include in the windowed stats.
func Dashboard(c *fiber.Ctx) error {
	rangeDays := 30
	if r, err := strconv.Atoi(c.Query("range")); err == nil && r > 0 && r <= 365 {
		rangeDays = r
	}
	since := time.Now().AddDate(0, 0, -rangeDays).Truncate(24 * time.Hour)

	db := database.DB
	var out dashboardResponse
	out.Kpi.RangeDays = rangeDays

	// Total products & stock
	db.Model(&models.Product{}).Count(&out.Kpi.TotalProducts)
	type stockAgg struct {
		Units int64
		Cost  float64
		Price float64
	}
	var sa stockAgg
	db.Model(&models.Product{}).
		Select("COALESCE(SUM(quantity),0) AS units, COALESCE(SUM(quantity*cost),0) AS cost, COALESCE(SUM(quantity*price),0) AS price").
		Scan(&sa)
	out.Kpi.TotalStockUnits = sa.Units
	out.Kpi.StockValueCost = sa.Cost
	out.Kpi.StockValueRetail = sa.Price

	// Sales window
	type salesAgg struct {
		Count   int64
		Revenue float64
		Cogs    float64
	}
	var sales salesAgg
	db.Model(&models.Movement{}).
		Select(`
			COUNT(*) AS count,
			COALESCE(SUM(ABS(quantity_delta) * unit_price), 0) AS revenue,
			COALESCE(SUM(ABS(quantity_delta) * unit_cost), 0)  AS cogs
		`).
		Where("type = ? AND is_sale = ? AND created_at >= ?", models.MovementOut, true, since).
		Scan(&sales)
	out.Kpi.SalesCount = sales.Count
	out.Kpi.SalesRevenue = sales.Revenue
	out.Kpi.SalesCogs = sales.Cogs
	out.Kpi.SalesProfit = sales.Revenue - sales.Cogs

	// Purchases (movement IN)
	type purchAgg struct {
		Count int64
		Cost  float64
	}
	var purch purchAgg
	db.Model(&models.Movement{}).
		Select("COUNT(*) AS count, COALESCE(SUM(quantity_delta * unit_cost),0) AS cost").
		Where("type = ? AND created_at >= ?", models.MovementIn, since).
		Scan(&purch)
	out.Kpi.PurchasesCount = purch.Count
	out.Kpi.PurchasesCost = purch.Cost

	// Daily series (sales)
	type rawPoint struct {
		Day     time.Time
		Sales   int64
		Revenue float64
		Profit  float64
	}
	var rows []rawPoint
	db.Model(&models.Movement{}).
		Select(`
			DATE_TRUNC('day', created_at) AS day,
			COUNT(*) AS sales,
			COALESCE(SUM(ABS(quantity_delta) * unit_price), 0) AS revenue,
			COALESCE(SUM(ABS(quantity_delta) * (unit_price - unit_cost)), 0) AS profit
		`).
		Where("type = ? AND is_sale = ? AND created_at >= ?", models.MovementOut, true, since).
		Group("day").
		Order("day ASC").
		Scan(&rows)

	byDay := map[string]rawPoint{}
	for _, r := range rows {
		byDay[r.Day.Format("2006-01-02")] = r
	}
	for i := 0; i <= rangeDays; i++ {
		d := since.AddDate(0, 0, i)
		key := d.Format("2006-01-02")
		if p, ok := byDay[key]; ok {
			out.Series = append(out.Series, seriesPoint{
				Date: key, Sales: p.Sales, Revenue: p.Revenue, Profit: p.Profit,
			})
		} else {
			out.Series = append(out.Series, seriesPoint{Date: key})
		}
	}

	// Top products in window
	var tops []topProductRow
	db.Table("movements").
		Select(`
			movements.product_id AS product_id,
			products.name AS product_name,
			SUM(ABS(movements.quantity_delta)) AS units_sold,
			SUM(ABS(movements.quantity_delta) * movements.unit_price) AS revenue,
			SUM(ABS(movements.quantity_delta) * (movements.unit_price - movements.unit_cost)) AS profit
		`).
		Joins("LEFT JOIN products ON products.id = movements.product_id").
		Where("movements.type = ? AND movements.is_sale = ? AND movements.created_at >= ?", models.MovementOut, true, since).
		Group("movements.product_id, products.name").
		Order("units_sold DESC").
		Limit(5).
		Scan(&tops)
	out.TopProducts = tops

	// Recent movements
	db.Preload("User").Preload("Product").
		Order("created_at DESC").
		Limit(10).
		Find(&out.RecentMoves)

	// Low stock (threshold default 5, override via ?low_stock_threshold=N)
	threshold := 5
	if t, err := strconv.Atoi(c.Query("low_stock_threshold")); err == nil && t >= 0 {
		threshold = t
	}
	out.LowStockMax = threshold
	var lows []lowStockRow
	db.Model(&models.Product{}).
		Select("id, name, code, quantity").
		Where("quantity <= ?", threshold).
		Order("quantity ASC, name ASC").
		Limit(20).
		Scan(&lows)
	out.LowStock = lows

	return c.JSON(out)
}
