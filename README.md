# HIMS Integration API

Express wrapper for TN HMIS login and patient registration, based on `HIMS_Integration.docx`.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Service health |
| `POST` | `/api/auth/login` | Login to TN HMIS |
| `POST` | `/HisServicesMobileApp/api/auth/login` | Same login path as TN HMIS |
| `POST` | `/api/patients/register` | Register patient (auto-login + save) |
| `POST` | `/registrationServices/savePatientDetails` | Same registration path as TN HMIS |
| `POST` | `/HisServicesMobileApp/registrationServices/savePatientDetails` | Full TN HMIS registration path |

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

`HIMS_MODE=proxy` calls TN HMIS UAT. `HIMS_MODE=mock` returns local tokens and HIMS IDs without hitting UAT.

## Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "30e30d42c0b0432ec84e636e652d09c1a41cb77383aea79b30acf6b2bff7a56a148ba611e99ee57137d9fd529daf762152c5d92d6a171ecf9b9987bfb9b69fb2",
    "salt": "[B@15e64f55"
  }'
```

If the body is empty, the service uses `HIMS_USERNAME`, `HIMS_PASSWORD`, and `HIMS_SALT` from `.env`.

Success:

```json
{
  "success": true,
  "token": "...",
  "expiresAt": "...",
  "message": "..."
}
```

## Patient registration

JSON:

```bash
curl -X POST http://localhost:3000/api/patients/register \
  -H "Content-Type: application/json" \
  -d '{
    "hospCode": "12345",
    "hosName": "GH Chennai",
    "patName": "Test Patient",
    "fatherName": "Father",
    "motherName": "Mother",
    "spouseName": "",
    "gender": "M",
    "age": "32",
    "address": "1 Main Street",
    "stateCode": "33",
    "districtCode": "02",
    "mobile": "9876543210",
    "email": "test@example.com",
    "maritalStatus": "Married"
  }'
```

Form-urlencoded (TN HMIS field names):

```bash
curl -X POST http://localhost:3000/registrationServices/savePatientDetails \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -H "X-API-KEY: REGISTRATION-KEY-2025" \
  -d "hospCode=12345&hosName=GH%20Chennai&patName=Test%20Patient&fatherName=Father&motherName=Mother&spouseName=&patGender=M&patAge=32&address=1%20Main%20Street&stateCode=33&districtCode=02&patMobileNo=9876543210&email=test@example.com&maritalStatus=Married"
```

Aliases accepted in JSON: `gender` → `patGender`, `age` → `patAge`, `mobile` → `patMobileNo`.

Required fields: `hospCode`, `hosName`, `patName`, `patGender`, `patAge`, `address`, `stateCode`, `districtCode`, `patMobileNo`.

The registration handler logs in automatically, then posts to TN HMIS with:

- `Content-Type: application/x-www-form-urlencoded`
- `X-API-KEY: REGISTRATION-KEY-2025`
- `Authorization: Bearer <token>`
