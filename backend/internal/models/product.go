package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type StringArray []string

type Product struct {
	ID          uuid.UUID      `gorm:"type:uuid;primaryKey" json:"id"`
	Name        string         `gorm:"not null" json:"name"`
	Code        string         `gorm:"uniqueIndex;not null" json:"code"`
	Barcode     string         `gorm:"uniqueIndex" json:"barcode"`
	Description string         `json:"description"`
	Quantity    int            `gorm:"default:0" json:"quantity"`
	Images      StringArray    `gorm:"type:jsonb;serializer:json" json:"images"`
	Cost        float64        `gorm:"not null;default:0" json:"cost"`
	Price       float64        `gorm:"not null" json:"price"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

func (p *Product) BeforeCreate(tx *gorm.DB) error {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	return nil
}
