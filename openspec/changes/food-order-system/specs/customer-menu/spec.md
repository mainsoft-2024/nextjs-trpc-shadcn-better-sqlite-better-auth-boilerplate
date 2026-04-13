## ADDED Requirements

### Requirement: Customer can view menu by table URL
The system SHALL allow unauthenticated customers to access a menu page via `/order/:tableCode`. The page SHALL display all available menu items grouped by category with images, names, descriptions, and prices.

#### Scenario: Access menu via table URL
- **WHEN** customer opens `/order/:tableCode` with a valid table code
- **THEN** the menu page loads showing all available items grouped by category

#### Scenario: Invalid table code
- **WHEN** customer opens `/order/:tableCode` with an invalid code
- **THEN** an error message is shown indicating the table was not found

### Requirement: Customer can add items to cart
The system SHALL allow customers to add menu items to a cart with quantity selection and optional notes per item.

#### Scenario: Add item to cart
- **WHEN** customer taps a menu item and selects quantity
- **THEN** the item is added to the cart with the selected quantity

#### Scenario: Modify cart item quantity
- **WHEN** customer changes the quantity of an item in the cart
- **THEN** the cart updates to reflect the new quantity and total

### Requirement: Customer can submit order
The system SHALL allow customers to review the cart and submit the order. Upon submission, the order SHALL be created with status 'pending' and the cart SHALL be cleared.

#### Scenario: Submit order
- **WHEN** customer reviews the cart and taps submit
- **THEN** the order is created with status 'pending', associated with the table, and a confirmation is shown

#### Scenario: Empty cart submission
- **WHEN** customer tries to submit with an empty cart
- **THEN** the submit button is disabled