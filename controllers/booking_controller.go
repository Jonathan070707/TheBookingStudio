```go
package controllers

import (
	"net/http"
	"regexp"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

var hhmmRe = regexp.MustCompile(`^\d{2}:\d{2}$`)

type BookingCreateRequest struct {
	StudioID    uint   `json:"studio_id" binding:"required"`
	BookingDate string `json:"booking_date" binding:"required"`
	StartTime   string `json:"start_time" binding:"required"`
	EndTime     string `json:"end_time" binding:"required"`
}

type BookingController struct {
	DB *gorm.DB
}

func (bc *BookingController) CreateBooking(ctx *gin.Context) {
	var req BookingCreateRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"status": 400, "error": "Bad Request", "message": err.Error()})
		return
	}

	// Validate time format (HH:MM) and logical order
	if !hhmmRe.MatchString(req.StartTime) || !hhmmRe.MatchString(req.EndTime) {
		ctx.JSON(http.StatusBadRequest, gin.H{"status": 400, "error": "Bad Request", "message": "time must be HH:MM"})
		return
	}
	startParsed, _ := time.Parse("15:04", req.StartTime)
	endParsed, _ := time.Parse("15:04", req.EndTime)
	if !endParsed.After(startParsed) {
		ctx.JSON(http.StatusBadRequest, gin.H{"status": 400, "error": "Bad Request", "message": "end_time must be after start_time"})
		return
	}

	// Check availability (adjacent allowed)
	var conflicts int64
	bc.DB.Table("bookings").
		Where("studio_id = ? AND booking_date = ? AND status != ?", req.StudioID, req.BookingDate, "cancelled").
		Where("NOT (end_time <= ? OR start_time >= ?)", req.StartTime, req.EndTime).
		Count(&conflicts)
	if conflicts > 0 {
		ctx.JSON(http.StatusBadRequest, gin.H{"status": 400, "error": "Bad Request", "message": "studio is not available for the selected time slot"})
		return
	}

	// Load studio for price calc
	var studio struct {
		ID            uint
		PricePerHour  int64 `gorm:"column:price_per_hour"`
	}
	if err := bc.DB.Table("studios").Select("id, price_per_hour").Where("id = ?", req.StudioID).First(&studio).Error; err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"status": 400, "error": "Bad Request", "message": "invalid studio_id"})
		return
	}

	durationHours := endParsed.Sub(startParsed).Hours()
	if durationHours <= 0 {
		ctx.JSON(http.StatusBadRequest, gin.H{"status": 400, "error": "Bad Request", "message": "invalid duration"})
		return
	}
	total := int64(durationHours * float64(studio.PricePerHour))

	// Persist booking (keep original HH:MM strings)
	booking := map[string]any{
		"user_id":       ctx.GetUint("user_id"), // assumes middleware sets
		"studio_id":     req.StudioID,
		"booking_date":  req.BookingDate,
		"start_time":    req.StartTime,
		"end_time":      req.EndTime,
		"duration_hours": durationHours,
		"total_price":   total,
		"status":        "pending",
	}
	if err := bc.DB.Table("bookings").Create(&booking).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"status": 500, "error": "Internal Server Error", "message": "failed to create booking"})
		return
	}

	ctx.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "Booking berhasil dibuat.",
		"data":    booking,
	})
}
```