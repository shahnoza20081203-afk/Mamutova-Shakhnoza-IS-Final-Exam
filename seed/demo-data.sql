-- Sample catalog. Run after schema.sql. ON CONFLICT keeps repeat runs safe.
INSERT INTO categories (name) VALUES
    ('Apparel'), ('Accessories'), ('Stationery')
ON CONFLICT (name) DO NOTHING;

INSERT INTO products (sku, name, description, category_id, price, stock, product_options)
SELECT seed.sku, seed.name, seed.description, categories.id, seed.price, seed.stock, seed.product_options::jsonb
FROM (VALUES
    ('KBTU-001','Campus Hoodie','A comfortable KBTU hoodie for lectures and cool campus days.','Apparel',24900,18,'{"size":["XS","S","M","L","XL","XXL"],"color":["KBTU Blue","White"]}'),
    ('KBTU-002','KBTU Classic Tee','An everyday T-shirt in KBTU campus colors.','Apparel',11900,28,'{"size":["XS","S","M","L","XL","XXL"],"color":["KBTU Blue","White"]}'),
    ('KBTU-003','Varsity Cap','A lightweight KBTU cap for sunny days.','Apparel',8900,14,'{"color":["KBTU Blue","White"]}'),
    ('KBTU-004','Campus Tote','A reusable tote for campus essentials.','Accessories',6900,22,'{"color":["KBTU Blue","Natural"]}'),
    ('KBTU-005','KBTU Bottle','A reusable bottle for classes and study sessions.','Accessories',7900,6,'{"color":["KBTU Blue","White","Sky Blue"]}'),
    ('KBTU-006','Campus Lanyard','A campus lanyard for student cards and keys.','Accessories',2900,35,'{"color":["KBTU Blue","Royal Blue"]}'),
    ('KBTU-007','Study Notes Set','A stationery set for lectures and planning.','Stationery',3900,25,'{}'),
    ('KBTU-008','KBTU Notebook','A notebook for class notes and project ideas.','Stationery',3200,30,'{"color":["KBTU Blue","White"]}'),
    ('KBTU-009','Blue Campus Mug','A mug for a study break.','Accessories',5900,12,'{"color":["Campus Blue","White"]}')
) AS seed(sku, name, description, category, price, stock, product_options)
JOIN categories ON categories.name = seed.category
ON CONFLICT (sku) DO NOTHING;
