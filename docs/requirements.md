# FMCG Route-to-Market API
## 1 
The FMCG Route-to-Market API is a backend system
designed to manage field sales representatives,
their daily store visits, and retailer orders.

The system helps distributors manage their sales
operations while ensuring accurate inventory
and retailer credit management



## 2. Main Actors

- Distributor
- Sales Representative
- Retailer (Outlet)
- Product (SKU)


## 3. Core Functionalities

### 3.1 Daily Beat Planning

- Fetch the sales representative.
- Determine the weekday from the requested date.
- Find the assigned beat.
- Fetch all outlets belonging to that beat.
- Calculate distance using the Haversine formula.
- Sort outlets from nearest to farthest.
- Show whether an outlet has been visited today.


### 3.2 Store Check-in

- Accept sales representative ID.
- Accept outlet ID.
- Accept GPS coordinates.
- Verify the rep-outlet assignment.
- Calculate distance from the registered outlet.
- Allow check-in within 500 meters.
- Reject check-in beyond 500 meters.
- Save successful visits.  


### 3.3 Secondary Order Management

- Accept sales representative ID and outlet ID.
- Accept multiple product SKUs and quantities.
- Verify today's store check-in.
- Validate product availability.
- Calculate total order amount.
- Check retailer credit limit.
- Create order and order items.
- Deduct product inventory.
- Update retailer outstanding due.

All order operations must execute atomically.

Maintainable modular architecture.
- Strong input validation.
- Database consistency.
- Efficient database queries.
- Centralized error handling.
- Automated testing.
- Easy local setup using Docker.
- Clear API documentation.


## 5. Out of Scope

- Frontend application.
- Authentication and JWT.
- Role-based access control.
- Background job queues.