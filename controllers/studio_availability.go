package controllers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type StudioAvailabilityController struct {
	DB *gorm.DB
}

type availabilityRequest struct {
	Date      string `json:"date" binding:"required"`
	StartTime string `json:"start_time" binding:"required"`
	EndTime   string `json:"end_time" binding:"required"`
}

func (c *StudioAvailabilityController) CheckAvailability(ctx *gin.Context) {
	studioID := ctx.Param("id")

	var req availabilityRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"status":  http.StatusBadRequest,
			"error":   "Bad Request",
			"message": err.Error(),
		})
		return
	}

	// Parse times to ensure ordering
	start, err1 := time.Parse("15:04", req.StartTime)
	end, err2 := time.Parse("15:04", req.EndTime)
	if err1 != nil || err2 != nil || !end.After(start) {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"status":  http.StatusBadRequest,
			"error":   "Bad Request",
			"message": "invalid time range",
		})
		return
	}

	// Overlap condition: NOT (existing.end_time <= requested.start OR existing.start_time >= requested.end)
	// Meaning adjacency (end == start) is allowed (non-overlap)
	var conflicts []struct {
		ID          uint   `json:"id"`
		BookingDate string `json:"booking_date"`
		StartTime   string `json:"start_time"`
		EndTime     string `json:"end_time"`
		Status      string `json:"status"`
	}
	q := c.DB.Table("bookings").
		Select("id, booking_date, start_time, end_time, status").
		Where("studio_id = ? AND booking_date = ? AND status != ?", studioID, req.Date, "cancelled").
		Where("NOT (end_time <= ? OR start_time >= ?)", req.StartTime, req.EndTime)

	if err := q.Find(&conflicts).Error; err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{
			"status":  http.StatusInternalServerError,
			"error":   "Internal Server Error",
			"message": err.Error(),
		})
		return
	}

	if len(conflicts) == 0 {
		ctx.JSON(http.StatusOK, gin.H{
			"success": true,
			"data": gin.H{
				"available": true,
				"message":   "studio is available for the selected time slot",
			},
		})
		return
	}

	// Changed: return 200 instead of 400 when unavailable
	ctx.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"available": false,
			"message":   "studio is not available for the selected time slot",
			"details": gin.H{
				"conflicting_bookings": conflicts,
			},
		},
	})
}
