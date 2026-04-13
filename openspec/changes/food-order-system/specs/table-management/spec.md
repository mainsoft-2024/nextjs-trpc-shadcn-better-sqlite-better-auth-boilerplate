## ADDED Requirements

### Requirement: Admin can manage tables
The system SHALL allow the admin to create, edit, and delete tables. Each table SHALL have a name/number and a unique access code for customer ordering.

#### Scenario: Create a table
- **WHEN** admin creates a new table with a name
- **THEN** the table is created with an auto-generated unique access code

#### Scenario: Delete a table
- **WHEN** admin deletes a table
- **THEN** the table is removed from the system

### Requirement: Table generates order URL
The system SHALL generate a unique order URL for each table in the format `/order/:tableCode`. This URL SHALL be usable for QR code generation.

#### Scenario: View table order URL
- **WHEN** admin views the table list
- **THEN** each table shows its order URL that can be copied or used for QR code printing