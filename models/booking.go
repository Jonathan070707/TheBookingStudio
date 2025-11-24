package models

import (
	"time"

	"gorm.io/gorm"
)

// Booking represents a studio booking by a user
type Booking struct {
	gorm.Model
	UserID      uint      `json:"user_id"`       // ID of the user who made the booking
	StudioID    uint      `json:"studio_id"`     // ID of the booked studio
	BookingDate string    `json:"booking_date"`  // Date of the booking
	StartTime    string  `gorm:"type:varchar(5)" json:"start_time"` // HH:MM original
	EndTime      string  `gorm:"type:varchar(5)" json:"end_time"`   // HH:MM original
	DurationHours float64   `json:"duration_hours"` // Duration in hours
	TotalPrice   float64   `json:"total_price"`    // Total price for the booking
	Status       string    `json:"status"`        // Booking status (e.g., pending, confirmed, completed, cancelled)
	AdminNotes   string    `json:"admin_notes"`   // Notes from the admin
	CreatedAt    time.Time `json:"created_at"`    // Creation timestamp
	UpdatedAt    time.Time `json:"updated_at"`    // Update timestamp
}

// TableName sets the insert table name for this struct type
func (b *Booking) TableName() string {
	return "bookings"
}