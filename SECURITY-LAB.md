# Security Lab Notes (Arko-Only)

Use this file to capture findings and remediation progress for each baseline weakness.

## System trust boundaries

- Browser (React SPA) -> API (`/api/*`) -> SQLite database
- JWT bearer auth between browser and API
- Sensitive fields in transit and at rest: password, PAN, CVV, API keys, webhook secrets

## Findings and remediation tracker

### ARKO-LAB-01 Injection
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

### ARKO-LAB-02 Broken access control (resource ownership)
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

### ARKO-LAB-03 Broken access control (admin role gate)
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

### ARKO-LAB-04 Sensitive data exposure
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

### ARKO-LAB-05 Sensitive data in logs
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

### ARKO-LAB-06 Security misconfiguration (error leak)
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

### ARKO-LAB-07 Weak secret fallback
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

### ARKO-LAB-08 Insecure reset / impersonation flow
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

### ARKO-LAB-09 Plaintext card data at rest
- **What Arko highlighted:** _TODO_
- **Fix applied:** _TODO_
- **Residual risk / notes:** _TODO_

## Final validation checklist

- [ ] `npm run dev` starts and app is reachable on one URL
- [ ] Login works and dashboard loads
- [ ] All ARKO-LAB-01..09 are fixed or explicitly risk-accepted
- [ ] No placeholder TODO left where Arko prescribed a concrete fix
