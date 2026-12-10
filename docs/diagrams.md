# Use-case and ER diagrams

## Use-case diagram

```mermaid
flowchart LR
    Student[Student / visitor]
    Admin[Administrator]
    Shop((Browse and search catalog))
    Details((View details and variants))
    Review((Rate and review a product))
    Order((Place pickup order))
    QR((Show pickup QR))
    AdminLogin((Sign in as admin))
    Manage((Create, update, deactivate products))
    Discount((Manage discounts and stock))
    Fulfil((Find QR/code and update pickup status))
    BI((View BI dashboard))
    Student --> Shop
    Student --> Details
    Student --> Review
    Student --> Order
    Student --> QR
    Admin --> AdminLogin
    Admin --> Manage
    Admin --> Discount
    Admin --> Fulfil
    Admin --> BI
```

## ER diagram

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : contains
    PRODUCTS ||--o{ REVIEWS : receives
    PRODUCTS ||--o{ DISCOUNTS : has
    ORDERS ||--|{ ORDER_ITEMS : includes
    PRODUCTS ||--o{ ORDER_ITEMS : sold_as

    CATEGORIES {
        int id PK
        varchar name UK
    }
    PRODUCTS {
        int id PK
        varchar sku UK
        varchar name
        int category_id FK
        numeric price
        int stock
        text description
        jsonb product_options
        boolean is_active
    }
    REVIEWS {
        int id PK
        int product_id FK
        varchar customer_name
        int rating
        text comment
        timestamp created_at
    }
    DISCOUNTS {
        int id PK
        int product_id FK
        numeric discount_percent
        date start_date
        date end_date
        boolean is_active
    }
    ORDERS {
        int id PK
        varchar customer_name
        varchar customer_email
        varchar status
        numeric total
        date pickup_date
        time pickup_time
        text pickup_location
        text pickup_code UK
    }
    ORDER_ITEMS {
        int id PK
        int order_id FK
        int product_id FK
        varchar product_name
        int quantity
        numeric unit_price
    }
```
