## ADDED Requirements

### Requirement: Admin can create menu categories
The system SHALL allow the admin to create menu categories with a name and sort order.

#### Scenario: Create a new category
- **WHEN** admin submits a new category name
- **THEN** the category is created and appears in the menu category list

### Requirement: Admin can CRUD menu items
The system SHALL allow the admin to create, read, update, and delete menu items. Each menu item SHALL have: name, description, price, category, image, and availability toggle.

#### Scenario: Create a menu item with image
- **WHEN** admin fills in name, price, description, selects a category, and uploads an image
- **THEN** the menu item is created with the uploaded image stored at public/uploads/menu/

#### Scenario: Update a menu item
- **WHEN** admin edits an existing menu item's fields
- **THEN** the changes are saved and reflected immediately

#### Scenario: Delete a menu item
- **WHEN** admin deletes a menu item
- **THEN** the item is removed from the menu (soft or hard delete)

#### Scenario: Toggle item availability
- **WHEN** admin toggles an item's availability to off
- **THEN** the item is hidden from the customer menu

### Requirement: Menu items display with images
The system SHALL display menu item images uploaded by admin. Images SHALL be served from the public/uploads/menu/ directory.