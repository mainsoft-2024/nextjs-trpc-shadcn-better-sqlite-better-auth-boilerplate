## ADDED Requirements

### Requirement: Admin can view all orders in real-time
The system SHALL display a dashboard showing all orders with their table number, items, total amount, and status. The dashboard SHALL poll for new orders every 5 seconds.

#### Scenario: View incoming orders
- **WHEN** admin opens the order dashboard
- **THEN** all orders are displayed, sorted by most recent first, with table info and status

#### Scenario: New order appears
- **WHEN** a customer submits a new order
- **THEN** the order appears on the dashboard within 5 seconds (polling interval)

### Requirement: Admin can update order status
The system SHALL allow admin to change order status through the workflow: pending → preparing → ready → completed. Admin SHALL also be able to cancel an order.

#### Scenario: Move order to preparing
- **WHEN** admin clicks to start preparing a pending order
- **THEN** the order status changes to 'preparing'

#### Scenario: Mark order as ready
- **WHEN** admin clicks to mark a preparing order as ready
- **THEN** the order status changes to 'ready'

#### Scenario: Complete an order
- **WHEN** admin clicks to complete a ready order
- **THEN** the order status changes to 'completed'

#### Scenario: Cancel an order
- **WHEN** admin clicks to cancel an order
- **THEN** the order status changes to 'cancelled'

### Requirement: Dashboard filters by status
The system SHALL allow filtering orders by status (all, pending, preparing, ready, completed, cancelled).

#### Scenario: Filter orders
- **WHEN** admin selects a status filter
- **THEN** only orders matching that status are displayed