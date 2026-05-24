package handlers

import (
	"encoding/csv"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"

	"backend/internal/database"
	"backend/internal/middleware"
	"backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type movementInput struct {
	Type      string  `json:"type"`
	Quantity  int     `json:"quantity"`
	UnitCost  float64 `json:"unit_cost"`
	UnitPrice float64 `json:"unit_price"`
	IsSale    bool    `json:"is_sale"`
	Reason    string  `json:"reason"`
}

// CreateMovement registers an "in" (stock entrance) or "out" (sale/exit) movement.
func CreateMovement(c *fiber.Ctx) error {
	productID, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid product id"})
	}

	var input movementInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid body"})
	}
	mvType := models.MovementType(strings.ToLower(input.Type))
	if mvType != models.MovementIn && mvType != models.MovementOut {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "type must be 'in' or 'out'"})
	}
	if input.Quantity <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "quantity must be > 0"})
	}

	userID := middleware.CurrentUserID(c)
	var product models.Product
	var movement models.Movement

	err = database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.First(&product, "id = ?", productID).Error; err != nil {
			return err
		}

		delta := input.Quantity
		if mvType == models.MovementOut {
			delta = -input.Quantity
			if product.Quantity+delta < 0 {
				return errors.New("insufficient stock")
			}
		}

		unitCost := input.UnitCost
		unitPrice := input.UnitPrice
		if unitCost == 0 {
			unitCost = product.Cost
		}
		if unitPrice == 0 {
			unitPrice = product.Price
		}

		product.Quantity += delta
		if mvType == models.MovementIn && input.UnitCost > 0 {
			product.Cost = input.UnitCost
		}
		if mvType == models.MovementIn && input.UnitPrice > 0 {
			product.Price = input.UnitPrice
		}

		if err := tx.Save(&product).Error; err != nil {
			return err
		}

		reason := input.Reason
		if reason == "" {
			if mvType == models.MovementIn {
				reason = "Ingreso de stock"
			} else if input.IsSale {
				reason = "Venta"
			} else {
				reason = "Salida"
			}
		}

		movement = models.Movement{
			ProductID:     product.ID,
			UserID:        userID,
			Type:          mvType,
			QuantityDelta: delta,
			UnitCost:      unitCost,
			UnitPrice:     unitPrice,
			IsSale:        input.IsSale && mvType == models.MovementOut,
			Reason:        reason,
		}
		return tx.Create(&movement).Error
	})
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"movement": movement,
		"product":  product,
	})
}

func ListProductMovements(c *fiber.Ctx) error {
	productID, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid product id"})
	}
	var movements []models.Movement
	if err := database.DB.
		Preload("User").
		Where("product_id = ?", productID).
		Order("created_at DESC").
		Find(&movements).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(movements)
}

// buildMovementQuery: shared filter logic used by ListMovements and ExportMovementsCSV.
func buildMovementQuery(c *fiber.Ctx) (*gorm.DB, error) {
	q := database.DB.Model(&models.Movement{}).
		Preload("User").
		Preload("Product").
		Order("created_at DESC")

	if t := c.Query("type"); t != "" {
		q = q.Where("type = ?", t)
	}
	if u := c.Query("user_id"); u != "" {
		q = q.Where("user_id = ?", u)
	}
	if isSale := c.Query("is_sale"); isSale != "" {
		q = q.Where("is_sale = ?", isSale == "true")
	}
	if pid := c.Query("product_id"); pid != "" {
		q = q.Where("product_id = ?", pid)
	}
	if from := c.Query("from"); from != "" {
		t, err := parseFlexibleDate(from)
		if err != nil {
			return nil, fmt.Errorf("invalid 'from' date: %w", err)
		}
		q = q.Where("created_at >= ?", t)
	}
	if to := c.Query("to"); to != "" {
		t, err := parseFlexibleDate(to)
		if err != nil {
			return nil, fmt.Errorf("invalid 'to' date: %w", err)
		}
		// inclusive end of day
		t = t.Add(24 * time.Hour).Add(-time.Nanosecond)
		q = q.Where("created_at <= ?", t)
	}
	return q, nil
}

func parseFlexibleDate(s string) (time.Time, error) {
	for _, layout := range []string{
		"2006-01-02T15:04:05Z07:00",
		"2006-01-02T15:04:05",
		"2006-01-02 15:04:05",
		"2006-01-02",
	} {
		if t, err := time.Parse(layout, s); err == nil {
			return t, nil
		}
	}
	return time.Time{}, fmt.Errorf("unsupported date format: %s", s)
}

func ListMovements(c *fiber.Ctx) error {
	q, err := buildMovementQuery(c)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	limit := 100
	if l, err := strconv.Atoi(c.Query("limit")); err == nil && l > 0 && l <= 1000 {
		limit = l
	}
	q = q.Limit(limit)

	var movements []models.Movement
	if err := q.Find(&movements).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(movements)
}

// ExportMovementsCSV streams a CSV with the same filters as ListMovements.
func ExportMovementsCSV(c *fiber.Ctx) error {
	q, err := buildMovementQuery(c)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	var movements []models.Movement
	if err := q.Limit(10000).Find(&movements).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	filename := fmt.Sprintf("movimientos_%s.csv", time.Now().Format("20060102_150405"))
	c.Set("Content-Type", "text/csv; charset=utf-8")
	c.Set("Content-Disposition", fmt.Sprintf("attachment; filename=\"%s\"", filename))

	var buf strings.Builder
	// UTF-8 BOM so Excel detects encoding correctly
	buf.WriteString("\xEF\xBB\xBF")
	w := csv.NewWriter(&buf)
	_ = w.Write([]string{
		"fecha", "tipo", "es_venta", "producto", "codigo", "usuario",
		"cantidad_delta", "precio_costo", "precio_venta", "subtotal", "motivo",
	})
	for _, m := range movements {
		productName := ""
		productCode := ""
		if m.Product != nil {
			productName = m.Product.Name
			productCode = m.Product.Code
		}
		username := ""
		if m.User != nil {
			username = m.User.Username
		}
		qty := m.QuantityDelta
		if qty < 0 {
			qty = -qty
		}
		subtotal := float64(qty) * m.UnitPrice
		_ = w.Write([]string{
			m.CreatedAt.Format(time.RFC3339),
			string(m.Type),
			strconv.FormatBool(m.IsSale),
			productName,
			productCode,
			username,
			strconv.Itoa(m.QuantityDelta),
			fmt.Sprintf("%.2f", m.UnitCost),
			fmt.Sprintf("%.2f", m.UnitPrice),
			fmt.Sprintf("%.2f", subtotal),
			m.Reason,
		})
	}
	w.Flush()
	if err := w.Error(); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.SendString(buf.String())
}
