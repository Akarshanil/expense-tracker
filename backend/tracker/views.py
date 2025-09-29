from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError  # ADD THIS LINE
from django.db.models import Sum
from .models import User, Category, Expense
from .serializers import (
    UserSerializer, CategorySerializer, 
    ExpenseSerializer, ExpenseCreateSerializer
)


class UserViewSet(viewsets.ModelViewSet):
    """API endpoint for User CRUD operations"""
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]


class CategoryViewSet(viewsets.ModelViewSet):
    """API endpoint for Category CRUD operations"""
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]

class ExpenseViewSet(viewsets.ModelViewSet):
    """API endpoint for Expense CRUD operations"""
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Get user from JWT token
        auth_user = self.request.user
        try:
            user = User.objects.get(email=auth_user.email)
            return Expense.objects.filter(user=user).select_related('user', 'category').order_by('-expense_date', '-created_at')
        except User.DoesNotExist:
            return Expense.objects.none()

    def perform_create(self, serializer):
        auth_user = self.request.user
        try:
            user = User.objects.get(email=auth_user.email)
            serializer.save(user=user)
        except User.DoesNotExist:
            raise ValidationError("User profile not found")
    
    def perform_update(self, serializer):
        # Ensure the user cannot be changed during update
        auth_user = self.request.user
        try:
            user = User.objects.get(email=auth_user.email)
            serializer.save(user=user)
        except User.DoesNotExist:
            raise ValidationError("User profile not found")
    
    def get_serializer_class(self):
        # Use ExpenseCreateSerializer for both create and update
        if self.action in ['create', 'update', 'partial_update']:
            return ExpenseCreateSerializer
        return ExpenseSerializer


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def monthly_summary(request):
    """
    Generate monthly expense summary report for authenticated user.
    GET /api/reports/monthly_summary/?year=YYYY&month=MM
    """
    year = request.query_params.get('year')
    month = request.query_params.get('month')

    if not all([year, month]):
        return Response(
            {"error": "year and month are required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        year = int(year)
        month = int(month)
        
        if not (1 <= month <= 12):
            raise ValueError("Month must be between 1 and 12")
        
        # Get user from JWT token
        auth_user = request.user
        user = User.objects.get(email=auth_user.email)
            
    except ValueError as e:
        return Response(
            {"error": f"Invalid parameter: {str(e)}"},
            status=status.HTTP_400_BAD_REQUEST
        )
    except User.DoesNotExist:
        return Response(
            {"error": "User not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    # Get expenses
    expenses = Expense.objects.filter(
        user=user,
        expense_date__year=year,
        expense_date__month=month
    ).select_related('category')
    
    # Group by category
    category_totals = {}
    for expense in expenses:
        cat_name = expense.category.name
        if cat_name not in category_totals:
            category_totals[cat_name] = 0
        category_totals[cat_name] += float(expense.amount)
    
    # Format response
    expenses_by_category = [
        {
            "category_name": cat_name,
            "total_amount": f"{total:.2f}"
        }
        for cat_name, total in sorted(
            category_totals.items(), 
            key=lambda x: x[1], 
            reverse=True
        )
    ]
    
    total_expenses = sum(category_totals.values())

    return Response({
        "total_expenses": f"{total_expenses:.2f}",
        "expenses_by_category": expenses_by_category
    })