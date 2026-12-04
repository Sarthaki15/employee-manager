# Employee Directory

A full-stack web application for managing employee records. Add, edit, search and delete employees through a React interface backed by a Spring Boot REST API and a MySQL database.

## Tech Stack

| Layer     | Technology                                              |
|-----------|---------------------------------------------------------|
| Frontend  | React 18, Vite 5, plain CSS (light and dark mode)       |
| Backend   | Java 17, Spring Boot 3.3, Spring Web, Spring Data JPA   |
| Validation| Jakarta Bean Validation (`@NotBlank`, `@Email`, ...)    |
| Database  | MySQL 8, accessed through Hibernate                     |
| Build     | Maven (backend), npm (frontend)                         |

## Project Structure

```
employee-manager/
├── backend/
│   ├── pom.xml
│   └── src/main/
│       ├── resources/application.properties   # DB connection and server settings
│       └── java/com/example/employees/
│           ├── EmployeeApplication.java       # Spring Boot entry point
│           ├── Employee.java                  # JPA entity (maps to the employees table)
│           ├── EmployeeRepository.java        # Database access and search query
│           ├── EmployeeController.java        # REST endpoints
│           ├── ApiExceptionHandler.java       # Friendly validation and duplicate-email errors
│           └── WebConfig.java                 # CORS settings
└── frontend/
    ├── index.html
    ├── vite.config.js                         # Dev server and /api proxy
    └── src/
        ├── main.jsx                           # React entry point
        ├── App.jsx                            # Form, search box and table
        ├── api.js                             # fetch calls to the backend
        └── styles.css
```

## How It Works

### Architecture

```mermaid
flowchart LR
    A[Browser<br/>React UI] -->|HTTP JSON /api/employees| B[Spring Boot<br/>REST Controller]
    B --> C[Spring Data JPA<br/>Repository]
    C -->|SQL via Hibernate| D[(MySQL<br/>employeedb)]
```

### Request flow

1. The user fills in the form or types in the search box in the React app (`App.jsx`).
2. `api.js` sends a JSON request to `/api/employees`. In development, Vite proxies `/api` to `http://localhost:8080`.
3. `EmployeeController` receives the request. For POST and PUT, `@Valid` checks the data against the rules on the `Employee` entity.
4. `EmployeeRepository` (Spring Data JPA) runs the SQL through Hibernate against MySQL.
5. The saved or fetched data returns as JSON, and React re-renders the table.

### Features

- **Create, edit and delete** employees from one page.
- **Search** by first name, last name, email or department. The input is debounced (250 ms), so the backend isn't called on every keystroke.
- **Validation** on the server: first name, last name, email and department are required, the email must be well formed, and salary can't be negative. Errors appear in the form.
- **Unique email:** adding or editing to an email that already exists returns a `409` error with a readable message.
- **Automatic schema:** Hibernate creates and updates the `employees` table at startup (`ddl-auto=update`), so no SQL scripts are needed.

### REST API

| Method | Endpoint                | Description                                   |
|--------|-------------------------|-----------------------------------------------|
| GET    | `/api/employees`        | List all employees, sorted by name            |
| GET    | `/api/employees?q=text` | Search by name, email or department           |
| GET    | `/api/employees/{id}`   | Get one employee                              |
| POST   | `/api/employees`        | Create an employee                            |
| PUT    | `/api/employees/{id}`   | Update an employee                            |
| DELETE | `/api/employees/{id}`   | Delete an employee                            |

Example request body:

```json
{
  "firstName": "Asha",
  "lastName": "Patil",
  "email": "asha.patil@example.com",
  "department": "Engineering",
  "position": "Backend Developer",
  "salary": 900000,
  "joinDate": "2024-07-01"
}
```

### Database

One table, `employees`, with these columns:

| Column       | Type            | Notes                 |
|--------------|-----------------|-----------------------|
| `id`         | BIGINT          | Primary key, auto-increment |
| `first_name` | VARCHAR(255)    | Required              |
| `last_name`  | VARCHAR(255)    | Required              |
| `email`      | VARCHAR(255)    | Required, unique      |
| `department` | VARCHAR(255)    | Required              |
| `position`   | VARCHAR(255)    | Optional              |
| `salary`     | DECIMAL(38,2)   | Optional              |
| `join_date`  | DATE            | Optional              |

## Prerequisites

- Java 17 or newer (`java -version`)
- Maven 3.9 or newer (`mvn -v`)
- Node.js 18 or newer and npm (`node -v`)
- MySQL 8 running locally on port 3306

## Running Locally (Development)

### 1. Set up the database

```sql
CREATE DATABASE employeedb;
```

Open `backend/src/main/resources/application.properties` and set your own MySQL credentials:

```properties
spring.datasource.username=root
spring.datasource.password=your_password
```

### 2. Start the backend

```bash
cd backend
mvn spring-boot:run
```

Check that it works by opening <http://localhost:8080/api/employees>. You should see `[]`.

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

## Deploying to Production

### Option A: Single server (Linux VM)

**1. Install the requirements**

```bash
sudo apt update
sudo apt install -y openjdk-17-jre-headless mysql-server nginx
```

**2. Create the production database and user**

```sql
CREATE DATABASE employeedb;
CREATE USER 'empapp'@'localhost' IDENTIFIED BY 'a_strong_password';
GRANT ALL PRIVILEGES ON employeedb.* TO 'empapp'@'localhost';
FLUSH PRIVILEGES;
```

**3. Build the backend**

```bash
cd backend
mvn clean package -DskipTests
```

This creates `target/employees-1.0.0.jar`. Copy it to the server, for example `/opt/employees/`.

**4. Run the backend as a service.** Pass credentials as environment variables instead of editing the properties file:

```ini
# /etc/systemd/system/employees.service
[Unit]
Description=Employee Directory API
After=mysql.service

[Service]
User=www-data
Environment=SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/employeedb?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
Environment=SPRING_DATASOURCE_USERNAME=empapp
Environment=SPRING_DATASOURCE_PASSWORD=a_strong_password
ExecStart=/usr/bin/java -jar /opt/employees/employees-1.0.0.jar
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now employees
```

**5. Build the frontend**

```bash
cd frontend
npm install
npm run build
```

Copy the contents of `frontend/dist` to `/var/www/employees` on the server.

**6. Configure Nginx** to serve the frontend and forward API calls to Spring Boot:

```nginx
# /etc/nginx/sites-available/employees
server {
    listen 80;
    server_name your-domain.com;

    root /var/www/employees;
    index index.html;

    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        try_files $uri /index.html;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/employees /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

**7. Add HTTPS (recommended)**

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

Because Nginx serves both the frontend and the API from the same domain, no CORS changes are needed in production.

### Option B: Single jar (frontend served by Spring Boot)

1. Run `npm run build` in `frontend`.
2. Copy everything from `frontend/dist` into `backend/src/main/resources/static/`.
3. Run `mvn clean package` in `backend`.
4. Run `java -jar target/employees-1.0.0.jar`.

The app is then available at `http://localhost:8080` from one process. Note that browser refreshes on non-root paths would need a fallback route if you add client-side routing later. This app uses a single page, so it works as is.

## Configuration Reference

| Setting | Where | Default |
|---------|-------|---------|
| Server port | `server.port` in `application.properties` | `8080` |
| DB URL, user, password | `spring.datasource.*` (or `SPRING_DATASOURCE_*` environment variables) | `localhost:3306/employeedb`, `root` |
| Schema management | `spring.jpa.hibernate.ddl-auto` | `update` (use `validate` in production once the schema is stable) |
| Allowed CORS origin | `WebConfig.java` | `http://localhost:5173` |
| Dev proxy target | `server.proxy` in `vite.config.js` | `http://localhost:8080` |

## Troubleshooting

| Problem | Likely cause and fix |
|---------|----------------------|
| `Access denied for user 'root'` | Wrong MySQL password in `application.properties` |
| `Communications link failure` | MySQL isn't running or is on another port |
| UI says "Can't reach the server" | Backend isn't running on port 8080 |
| Port 8080 already in use | Change `server.port` and update the proxy in `vite.config.js` |
| "An employee with this email already exists" | Emails must be unique; use a different one |
| Blank page after deploying | Check that the Nginx `root` points to the `dist` contents and that `index.html` is there |

## Ideas for Next Steps

- Login and roles with Spring Security and JWT
- Pagination and sorting for large lists
- A separate `Department` entity with a relationship to `Employee`
- Docker Compose to run MySQL, the backend and the frontend together
- Automated tests with JUnit and React Testing Library