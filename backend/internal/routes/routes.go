package routes

import (
	"backend/internal/handlers"
	"backend/internal/middleware"

	"github.com/gofiber/fiber/v2"
)

func Register(app *fiber.App) {
	api := app.Group("/api")

	// Public auth endpoints
	auth := api.Group("/auth")
	auth.Post("/login", handlers.Login)
	auth.Post("/refresh", handlers.Refresh)
	auth.Post("/logout", handlers.Logout)

	// Protected group
	protected := api.Group("", middleware.RequireAuth())

	protected.Get("/auth/me", handlers.Me)
	protected.Put("/auth/password", handlers.ChangePassword)

	// Products
	products := protected.Group("/products")
	products.Get("/", handlers.ListProducts)
	products.Post("/", handlers.CreateProduct)
	products.Put("/:id", handlers.UpdateProduct)
	products.Delete("/:id", handlers.DeleteProduct)
	products.Get("/:id/movements", handlers.ListProductMovements)
	products.Post("/:id/movements", handlers.CreateMovement)

	// Movements (global)
	protected.Get("/movements", handlers.ListMovements)
	protected.Get("/movements/export.csv", handlers.ExportMovementsCSV)

	// Stats
	protected.Get("/stats/dashboard", handlers.Dashboard)

	// Users admin
	users := protected.Group("/users", middleware.RequireAdmin())
	users.Get("/", handlers.ListUsers)
	users.Post("/", handlers.CreateUser)
	users.Put("/:id", handlers.UpdateUser)
	users.Delete("/:id", handlers.DeleteUser)
}
