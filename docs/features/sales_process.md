# Sales Process Documentation

This document outlines the detailed sales process, the database petitions executed on load, and the various paths a user can take to complete a sale within the Point of Sale (POS) interface (`/sales/new`).

## Database Petitions on Load

When the user visits `/sales/new`, the server concurrently executes the following database queries via `Promise.all` in `page.tsx`:

1. `getAllCustomers()`: Fetches the list of registered customers.
2. `getAllProducts()`: Fetches all products (to extract variants).
3. `getAllStock()`: Fetches inventory counts to determine available stock.

These queries are processed to only pass active products with `stock > 0` down to the `PosClient` component, ensuring the user only selects items that are currently available.

## Sales Process Diagram

```mermaid
flowchart TD
    Start([Visit /sales/new]) --> LoadData[Server fetches Customers, Products, Stock]
    LoadData --> POS[POS Interface Loads]

    POS --> AddProducts{1. Add Products to Cart}
    AddProducts --> Cart[Adjust Quantities]

    Cart --> Customer{2. Select Customer?}
    Customer -->|Yes, Existing| SelectCust[Select from Search]
    Customer -->|Yes, New| CreateCust[Open Modal & Create Customer]
    CreateCust -.->|DB Petition: createCustomer| SelectCust
    Customer -->|No| Tags
    SelectCust --> Tags

    Tags[3. Select Categorization Tags] --> Modifiers{4. Add Discount / Shipping?}
    Modifiers -->|Yes| ApplyMod[Enter Discount/Shipping]
    Modifiers -->|No| Payment
    ApplyMod --> Payment

    Payment{5. Payment Path}

    Payment -->|Full Payment| FullPay[Select 1 Payment Method]
    FullPay --> Checkout[Click Finalizar]

    Payment -->|Split Payment| SplitPay[Select Multiple Methods & Divide Total]
    SplitPay --> Checkout

    Payment -->|Credit / Partial| CreditPay[Toggle 'Venta a Crédito' & Set Initial Payment]
    CreditPay --> Checkout

    Checkout --> Action([processSaleAction])
    Action --> Lookup[Lookup Financial Accounts]
    Lookup --> SaveSale[(DB: Register Sale, Payments, Adjust Inventory)]
    SaveSale --> End([Redirect to /sales])
```

## Available Paths

The following are the different scenarios and paths a user can take during the checkout process:

### 1. Standard Full Payment Sale (Step 5)

- User adds products to cart.
- Selects a single payment method.
- Submits the sale.
- Status is marked as `PAID`.
- Registers a single payment transaction.

### 2. Split Payment Sale (Step 5)

- User adds products to cart.
- Selects multiple payment methods (e.g., Cash and QR/Transfer).
- Adjusts the amount paid by each method so the sum matches the total.
- Submits the sale.
- Status is marked as `PAID` with multiple payment transactions recorded against their respective financial accounts.

### 3. Credit - Partial Payment Sale (Step 5)

- User adds products to cart.
- Toggles "¿Es Venta a Crédito?".
- Inputs a partial amount paid (greater than `0` but less than the total).
- Submits the sale.
- Status is marked as `PARTIAL` and the remaining balance is recorded as customer debt.

### 4. Credit - No Initial Payment (Pending) (Step 5)

- User adds products to cart.
- Toggles "¿Es Venta a Crédito?".
- Leaves the initial amount paid as `0`.
- Submits the sale.
- Status is marked as `PENDING` with the full total recorded as customer debt.

### 5. Sale with Modifiers: Discount & Shipping (Step 4)

- User adds a **Discount**. The system validates that the discount cannot exceed the subtotal of the cart.
- User adds **Shipping Cost** which increases the final total.
- Submits the sale through any of the payment methods.

### 6. New Customer Creation Path (Step 2)

- During the sale, the user clicks the `+` button.
- Submits the new customer form.
- Triggers `fastCreateCustomerAction` which saves the customer to the database immediately and automatically selects them for the current sale without losing cart progress.

### 7. Cancel Sale

- User clicks "Cancelar Venta" at the bottom.
- Redirects back to `/sales` without recording any transactions.
