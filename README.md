# Smart Expense Tracker

A full-stack expense tracking application built with Django REST Framework and React. Track your expenses, categorize them, and generate insightful monthly reports with interactive visualizations.

## Features

- JWT-based authentication (register, login, logout)
- Track expenses with categories, amounts, descriptions, and dates
- Monthly expense reports with pie charts and bar graphs
- Full CRUD operations for expenses (Create, Read, Update, Delete)
- Modern, responsive UI with clean design
- Real-time data updates

## Tech Stack

**Backend:**
- Django 4.x
- Django REST Framework
- SQLite (default) 
- Simple JWT for authentication

**Frontend:**
- React 18
- Recharts for data visualization
- Modern CSS with inline styling

## Setup Instructions

### Prerequisites

- Python 3.8+
- Node.js 16+
- npm 


## Create and activate virtual environment


# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate


## Frontend Setup ##
Navigate to frontend directory
cd frontend
# Install dependencies
npm install
npm install recharts

# ...Database Schema...
User Model
- id (Primary Key)
- name (CharField)
- email (EmailField, unique)
- created_at (DateTimeField)
Category Model
- id (Primary Key)
- name (CharField, unique)
- created_at (DateTimeField)
Expense Model
- id (Primary Key)
- user (ForeignKey to User, CASCADE)
- category (ForeignKey to Category, RESTRICT)
- amount (DecimalField)
- description (TextField, optional)
- expense_date (DateField)
- created_at (DateTimeField)

## SQL Query for Monthly Summary Report
# Using Django ORM
expenses = Expense.objects.filter(
    user=user,
    expense_date__year=year,
    expense_date__month=month
).select_related('category')

# This translates to SQL:
SELECT e.*, c.name as category_name
FROM expenses e
INNER JOIN categories c ON e.category_id = c.id
WHERE e.user_id = ? 
  AND EXTRACT(YEAR FROM e.expense_date) = ?
  AND EXTRACT(MONTH FROM e.expense_date) = ?
ORDER BY e.expense_date DESC

# Why this approach:
Filtering by year/month uses database-level date functions for efficiency
Aggregation done in Python for flexibility, but could be moved to SQL for larger datasets

Low Complexity
Q: Why did you choose a DECIMAL or NUMERIC type for the amount column instead of FLOAT?
1 DECIMAL stores exact decimal values, while FLOAT uses binary approximation which can cause rounding errors. 
 # FLOAT issues
   0.1 + 0.2  # = 0.30000000000000004 (unexpected!)
   
# DECIMAL precision
   Decimal('0.1') + Decimal('0.2')  # = 0.3 (exact!)

2 When dealing with money, even tiny rounding errors compound over time. If calculating totals of thousands of transactions, FLOAT errors could result in cents or dollars of discrepancy.


Q: What is the purpose of a foreign key constraint?
Ensures that relationships between tables remain valid. An expense cannot reference a non-existent category or user.

Q: The current design requires passing a user_id with each request. What are the security drawbacks of this method, and what would be a more robust authentication system to implement?

Malicious users could modify user_id in requests to access other users' data
No way to verify the requester is actually that user
If user_id is exposed, attackers can impersonate users

We implemented JWT (JSON Web Tokens) authentication, which solves these issues:

Token-Based: Server generates signed tokens containing user identity
Stateless: No server-side session storage needed
Secure: Tokens are cryptographically signed, cannot be forged
Automatic User Extraction: Backend extracts user from token, not from request body

Q: If the expenses table grew to millions of records, what steps would you take to ensure the monthly summary report remains fast for all users?

Database Indexing: Add composite indexes on (user_id, expense_date, category_id) to speed up filtered queries
Move Aggregation to SQL: Use Django ORM's aggregate() and annotate() instead of Python loops:
Caching: Implement Redis/Memcached to cache monthly reports for 1 hour, reducing repeated database queries
Pagination: Add pagination to expense lists to avoid loading thousands of rows at once
