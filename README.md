# Apple.NET - Separate Apps

This repository contains two separate Android applications that share a Firebase backend:

## 📱 user-app/ (com.applenet.app)
The main user-facing application with:
- Home, Cards, Starlink, Chat, Credit pages
- Telecom Payment (سداد الاتصالات) with prefix detection
- Balance system with purchase deduction
- Firebase Auth, PIN lock, biometric auth
- Push notifications via FCM
- Arabic/English i18n with RTL support

## 🔧 admin-app/ (com.applenet.admin)  
The admin panel application with:
- Admin-only login (role: admin or network_manager)
- Dashboard with statistics
- User management
- Network management
- Telecom payment management (providers, networks, packages)
- API management with flexible variable templates
- Card management (single/bulk)
- Deposit approval/rejection
- Broadcast notifications
- Settings management

Both apps connect to the same Firebase project (applenet711).
