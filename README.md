# ServicePro Management System

A full-stack service management platform with Admin, Customer, and Employee portals.

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB

## Installation

### Clone the repository

```bash
git clone https://github.com/Kobitharsan/ServicePro_Management_System.git
cd ServicePro_Management_System
```

### Install Server Dependencies

```bash
cd server
npm install
```

### Install Client Dependencies

```bash
cd ../client
npm install
```

## Environment Variables

Create a file named `.env` inside the `server` folder. Ask the project lead for the values. Never commit this file to Git.

```env
MONGO_URI=
JWT_SECRET=
PORT=5000
```

## Running the Project

Use two terminals.

### Start the Server

```bash
cd server
node server.js
```

When it starts, the terminal should list every customer and employee route as `mounted`, followed by `Server running on port 5000`.

### Start the Client

```bash
cd client
npm run dev
```

## Ports

- Server: http://localhost:5000
- Client: the address Vite prints (usually http://localhost:5173)

## Portals

| Portal | Login page | After login |
|---|---|---|
| Customer | `/login` | `/customer/dashboard` |
| Employee | `/login` | `/employee` |
| Admin | `/login` or `/admin-login` | `/admin/dashboard` |

## Project Structure

```text
ServicePro_Management_System/
├── client/    React frontend (admin, customer and employee portals)
├── server/    Express API
│   └── modules/
│       ├── customer/    Customer portal API
│       └── employee/    Employee portal API
├── docs/      Project documentation
└── README.md
```

## Current Limitations

- Online card payment and PDF invoice download are hidden for now. Payments are recorded by the admin.
- The client bundle is larger than 500 kB. This is a build warning, not an error.