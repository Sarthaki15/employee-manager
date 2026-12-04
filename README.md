# Employee Directory: React + Spring Boot + MySQL

```
employee-manager/
├── backend/   Spring Boot 3 (Java 17, Maven, JPA)
└── frontend/  React 18 (Vite)
```

## 1. Database
Install MySQL 8 and make sure it is running. The database `employeedb` is created
automatically. To create it yourself:

```sql
CREATE DATABASE employeedb;
```

Set your MySQL username and password in `backend/src/main/resources/application.properties`.
The `employees` table is created automatically by Hibernate (`ddl-auto=update`).

## 2. Backend (http://localhost:8080)
```bash
cd backend
mvn spring-boot:run
```

## 3. Frontend (http://localhost:5173)
```bash
cd frontend
npm install
npm run dev
```
Vite proxies `/api` to the backend, so no extra setup is needed.

## REST API
| Method | Endpoint                 | Purpose                                   |
|--------|--------------------------|-------------------------------------------|
| GET    | /api/employees?q=text    | List employees, optional search           |
| GET    | /api/employees/{id}      | Get one employee                          |
| POST   | /api/employees           | Create (email must be unique)             |
| PUT    | /api/employees/{id}      | Update                                    |
| DELETE | /api/employees/{id}      | Delete                                    |
