package database

import (
	"log"
	"os"

	"backend/internal/models"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

// SeedAdmin creates a default admin user from env vars if no admin exists.
//   ADMIN_USERNAME (default: admin)
//   ADMIN_EMAIL    (default: admin@local)
//   ADMIN_PASSWORD (default: admin1234)
func SeedAdmin() {
	var count int64
	if err := DB.Model(&models.User{}).Where("role = ?", models.RoleAdmin).Count(&count).Error; err != nil {
		log.Printf("seed admin: count error: %v", err)
		return
	}
	if count > 0 {
		return
	}

	username := getenv("ADMIN_USERNAME", "admin")
	email := getenv("ADMIN_EMAIL", "admin@local")
	password := getenv("ADMIN_PASSWORD", "admin1234")

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		log.Printf("seed admin: bcrypt error: %v", err)
		return
	}

	admin := models.User{
		Username:     username,
		Email:        email,
		PasswordHash: string(hash),
		Role:         models.RoleAdmin,
	}
	if err := DB.Create(&admin).Error; err != nil {
		// If unique constraint fails, ignore (another instance already seeded)
		if err != gorm.ErrDuplicatedKey {
			log.Printf("seed admin: create error: %v", err)
		}
		return
	}
	log.Printf("seeded admin user '%s' (password: %s — change it!)", username, password)
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
