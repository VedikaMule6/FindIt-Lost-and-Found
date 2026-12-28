
# FindIt – Lost & Found Web Application

FindIt is a web-based Lost and Found Management System that helps people report, discover, and recover lost belongings through a simple and user-friendly platform.

The application connects people who have lost their belongings with those who have found them. It provides item reporting, claim verification, notifications, and private conversations to coordinate the return of belongings.

## Features

### User Management
- User registration and login.
- User profile management.
- Secure handling of user passwords through the existing application.

### Lost and Found Management
- Report lost and found items.
- Upload item images.
- Add item descriptions, categories, dates, and locations.
- Explore reported items.
- Search and discover items.
- Manage your own posts.

### Claim Management
- Submit claims for reported items.
- View submitted claims.
- Owner-side claim verification.
- Ask verification questions.
- Review claim evidence.
- Accept or reject claims.

### Notifications
- Receive notifications related to claim activities.
- Track claim updates.

### FindIt Connect – Chat System
- Chat between the item reporter and accepted claimant.
- Conversations stored in MySQL.
- Send and receive messages.
- Automatic message refresh.
- Unread message notification indicator.

## Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Fetch API

### Backend
- Node.js
- Express.js

### Database
- MySQL

### Development Tools
- Visual Studio Code
- Git
- GitHub
- MySQL Workbench

## Project Structure

```text
FindIt/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── itemRoutes.js
│   │   ├── claimRoutes.js
│   │   ├── notificationRoutes.js
│   │   └── chatRoutes.js
│   ├── uploads/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.js
│   │   ├── App.css
│   │   └── index.js
│   └── package.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/VedikaMule6/FindIt-Lost-and-Found.git
```

### 2. Navigate to the Project

```bash
cd FindIt-Lost-and-Found
```

### 3. Backend Setup

Open the backend folder:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Configure your MySQL database connection in:

```text
backend/config/db.js
```

Create the required database and tables using the SQL scripts for the project.

Start the backend server:

```bash
node server.js
```

The backend runs on:

```text
http://localhost:5000
```

### 4. Frontend Setup

Open another terminal in the project root:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the React application:

```bash
npm start
```

The frontend will normally open at:

```text
http://localhost:3000
```

## Database

FindIt uses MySQL to store:

- User information
- Lost and found item details
- Claim requests
- Notifications
- Conversations
- Chat messages

Configure your database connection before starting the backend.

## Application Workflow

1. Register or log in to FindIt.
2. Report a lost or found item.
3. Explore available item posts.
4. Submit a claim for an item.
5. The item reporter verifies the claim.
6. The reporter accepts or rejects the claim.
7. After acceptance, the claimant and reporter can communicate through FindIt Connect.
8. Coordinate the return of the belonging.

## Future Enhancements

- Real-time messaging.
- Stronger authentication and authorization.
- Improved chat security and encryption.
- Email notifications.
- Deployment to a cloud platform.

## Author

**Vedika Mule**

GitHub: [VedikaMule6](https://github.com/VedikaMule6)

Project Repository:
[FindIt – Lost & Found](https://github.com/VedikaMule6/FindIt-Lost-and-Found)

---

**FindIt – Helping People Reconnect With Their Lost Belongings.**
