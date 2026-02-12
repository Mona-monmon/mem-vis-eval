# 3-Day Usability Test Plan for mem-vis
## Comprehensive Usability Evaluation - All 58 Metrics

---

## **Overview**

**Project:** mem-vis (Forensics Memory Visualization Tool)  
**Duration:** 3 Days  
**Target Users:** DF Analysts (primary) + Students (secondary)  
**Compliance:** WCAG 2.1 AA  
**Total Metrics:** 58 usability metrics across 12 categories

---

## **Day 1: Foundation & Core Functionality**
### **Duration:** 8 hours
### **Focus:** Critical path testing, effectiveness, basic accessibility

### **Morning Session (4 hours)**

#### **1. Setup & Smoke Tests (30 min)**
```bash
npm test tests/smoke.spec.ts
npm test tests/viz-render.spec.ts
