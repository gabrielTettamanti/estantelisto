package handlers

import (
	"encoding/json"
	"errors"
	"strings"

	"backend/internal/database"
	"backend/internal/middleware"
	"backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type productInput struct {
	Name        string   `json:"name"`
	Code        string   `json:"code"`
	Barcode     string   `json:"barcode"`
	Description string   `json:"description"`
	Quantity    int      `json:"quantity"`
	Images      []string `json:"images"`
	Cost        float64  `json:"cost"`
	Price       float64  `json:"price"`
}

func ListProducts(c *fiber.Ctx) error {
	query := database.DB.Model(&models.Product{}).Order("created_at DESC")

	if search := strings.TrimSpace(c.Query("search")); search != "" {
		like := "%" + strings.ToLower(search) + "%"
		query = query.Where(
			"LOWER(name) LIKE ? OR LOWER(code) LIKE ? OR LOWER(barcode) LIKE ?",
			like, like, like,
		)
	}

	var products []models.Product
	if err := query.Find(&products).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(products)
}

func CreateProduct(c *fiber.Ctx) error {
	var input productInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	if input.Name == "" || input.Code == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "name and code are required"})
	}

	userID := middleware.CurrentUserID(c)

	product := models.Product{
		Name:        input.Name,
		Code:        input.Code,
		Barcode:     input.Barcode,
		Description: input.Description,
		Quantity:    input.Quantity,
		Images:      input.Images,
		Cost:        input.Cost,
		Price:       input.Price,
	}

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&product).Error; err != nil {
			return err
		}
		snap, _ := json.Marshal(product)
		return tx.Create(&models.Movement{
			ProductID:     product.ID,
			UserID:        userID,
			Type:          models.MovementCreate,
			QuantityDelta: product.Quantity,
			UnitCost:      product.Cost,
			UnitPrice:     product.Price,
			IsSale:        false,
			Reason:        "Producto creado",
			Snapshot:      string(snap),
		}).Error
	})
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	return c.Status(fiber.StatusCreated).JSON(product)
}

func UpdateProduct(c *fiber.Ctx) error {
	id, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid id"})
	}

	var product models.Product
	if err := database.DB.First(&product, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "product not found"})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	var input productInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}

	userID := middleware.CurrentUserID(c)
	oldQty := product.Quantity

	product.Name = input.Name
	product.Code = input.Code
	product.Barcode = input.Barcode
	product.Description = input.Description
	product.Quantity = input.Quantity
	product.Images = input.Images
	product.Cost = input.Cost
	product.Price = input.Price

	err = database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(&product).Error; err != nil {
			return err
		}
		snap, _ := json.Marshal(product)
		return tx.Create(&models.Movement{
			ProductID:     product.ID,
			UserID:        userID,
			Type:          models.MovementEdit,
			QuantityDelta: product.Quantity - oldQty,
			UnitCost:      product.Cost,
			UnitPrice:     product.Price,
			IsSale:        false,
			Reason:        "Producto editado",
			Snapshot:      string(snap),
		}).Error
	})
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	return c.JSON(product)
}

func DeleteProduct(c *fiber.Ctx) error {
	id, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid id"})
	}

	var product models.Product
	if err := database.DB.First(&product, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "product not found"})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	userID := middleware.CurrentUserID(c)

	err = database.DB.Transaction(func(tx *gorm.DB) error {
		snap, _ := json.Marshal(product)
		if err := tx.Create(&models.Movement{
			ProductID:     product.ID,
			UserID:        userID,
			Type:          models.MovementDelete,
			QuantityDelta: -product.Quantity,
			UnitCost:      product.Cost,
			UnitPrice:     product.Price,
			IsSale:        false,
			Reason:        "Producto eliminado",
			Snapshot:      string(snap),
		}).Error; err != nil {
			return err
		}
		return tx.Delete(&product).Error
	})
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	return c.SendStatus(fiber.StatusNoContent)
}
