package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// MovementType describes what happened.
//   - "in"     stock entrance (purchase, restock)
//   - "out"    stock exit (sale or other reason)
//   - "create" the product itself was created
//   - "edit"   the product fields were modified
//   - "delete" the product was deleted
type MovementType string

const (
	MovementIn     MovementType = "in"
	MovementOut    MovementType = "out"
	MovementCreate MovementType = "create"
	MovementEdit   MovementType = "edit"
	MovementDelete MovementType = "delete"
)

type Movement struct {
	ID            uuid.UUID    `gorm:"type:uuid;primaryKey" json:"id"`
	ProductID     uuid.UUID    `gorm:"type:uuid;index;not null" json:"product_id"`
	Product       *Product     `gorm:"foreignKey:ProductID" json:"product,omitempty"`
	UserID        uuid.UUID    `gorm:"type:uuid;index;not null" json:"user_id"`
	User          *User        `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Type          MovementType `gorm:"type:varchar(16);not null" json:"type"`
	QuantityDelta int          `gorm:"not null;default:0" json:"quantity_delta"` // positive for in, negative for out
	UnitCost      float64      `gorm:"not null;default:0" json:"unit_cost"`
	UnitPrice     float64      `gorm:"not null;default:0" json:"unit_price"`
	IsSale        bool         `gorm:"default:false" json:"is_sale"`
	Reason        string       `json:"reason"`
	Snapshot      string       `gorm:"type:jsonb;serializer:json" json:"snapshot,omitempty"` // optional JSON blob of product state
	CreatedAt     time.Time    `json:"created_at"`
}

func (m *Movement) BeforeCreate(tx *gorm.DB) error {
	if m.ID == uuid.Nil {
		m.ID = uuid.New()
	}
	return nil
}
