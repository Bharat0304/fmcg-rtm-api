ALTER TABLE "products"
  ADD CONSTRAINT "products_stock_qty_nonneg" CHECK ("stock_qty" >= 0),
  ADD CONSTRAINT "products_unit_price_nonneg" CHECK ("unit_price" >= 0);

ALTER TABLE "outlets"
  ADD CONSTRAINT "outlets_credit_limit_nonneg" CHECK ("credit_limit" >= 0),
  ADD CONSTRAINT "outlets_current_due_nonneg" CHECK ("current_due" >= 0),
  ADD CONSTRAINT "outlets_current_due_within_credit_limit" CHECK ("current_due" <= "credit_limit"),
  ADD CONSTRAINT "outlets_lat_valid_range" CHECK ("lat" >= -90 AND "lat" <= 90),
  ADD CONSTRAINT "outlets_lng_valid_range" CHECK ("lng" >= -180 AND "lng" <= 180);

ALTER TABLE "visits"
  ADD CONSTRAINT "visits_lat_valid_range" CHECK ("lat" >= -90 AND "lat" <= 90),
  ADD CONSTRAINT "visits_lng_valid_range" CHECK ("lng" >= -180 AND "lng" <= 180),
  ADD CONSTRAINT "visits_distance_meters_nonneg" CHECK ("distance_meters" >= 0);

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_total_amount_nonneg" CHECK ("total_amount" >= 0);

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_qty_positive" CHECK ("qty" > 0),
  ADD CONSTRAINT "order_items_unit_price_nonneg" CHECK ("unit_price" >= 0);
