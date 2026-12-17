// src/routes/index.js
// Route registry for EvalBee Clone (P0.4). Each entry maps a pathname to a
// lazy component loader; the router (src/utils/router.js) dynamic-import()s
// it on demand so every feature module only loads when first visited.
//
// Splitting routes out of app.js (plan/04 §4.4, "route registry split by
// feature module") keeps the controller small as features grow.

import { t } from '../utils/i18n.js';

export const ROUTES = {
  '/': {
    name: 'home',
    component: () => import('../views/home-view.js'),
  },

  // Exams (P1.1)
  '/exams': {
    name: 'exams/list',
    title: t('nav.exams'),
    component: () => import('../views/exams/exams-list-view.js'),
  },
  '/exams/create': {
    name: 'exams/create',
    title: t('exam.new'),
    component: () => import('../views/exams/exam-form-view.js'),
  },
  '/exams/edit': {
    name: 'exams/edit',
    title: t('exam.edit'),
    component: () => import('../views/exams/exam-form-view.js'),
  },
  '/exams/detail': {
    name: 'exams/detail',
    title: t('exam.detail'),
    component: () => import('../views/exams/exam-detail-view.js'),
  },
  '/exams/key': {
    name: 'exams/key',
    title: t('exam.key.title'),
    component: () => import('../views/exams/exam-key-view.js'),
  },
  // Question-source import (Rev4 Q1.2). Identified via the exam id query param.
  '/exams/import': {
    name: 'exams/import',
    title: t('questions.import.title'),
    component: () => import('../views/exams/question-import-view.js'),
  },
  // Teacher question review (Rev4 Q1.3/Q1.4). Identified via the exam id query.
  '/exams/review': {
    name: 'exams/review',
    title: t('questions.review.title'),
    component: () => import('../views/exams/question-review-view.js'),
  },
  // Exam generation (Rev4 G1.1-G1.4). Identified via the exam id query.
  '/exams/generate': {
    name: 'exams/generate',
    title: t('generate.title'),
    component: () => import('../views/exams/exam-generate-view.js'),
  },

  // Sheets (Phase 2)
  '/sheets': {
    name: 'sheets',
    title: t('nav.sheets'),
    component: () => import('../views/sheets/sheets-view.js'),
  },

  // Scan / recognition (P2.6-P2.9)
  '/scan': {
    name: 'scan',
    title: t('scan.title'),
    component: () => import('../views/scan/scan-view.js'),
  },
  '/scan/bulk': {
    name: 'scan/bulk',
    title: t('scan.bulk.title'),
    component: () => import('../views/scan/scan-bulk-view.js'),
  },
  '/scan/review': {
    name: 'scan/review',
    title: t('review.title'),
    component: () => import('../views/scan/scan-review-view.js'),
  },
  '/scan/diagnostics': {
    name: 'scan/diagnostics',
    title: t('diagnostics.title'),
    component: () => import('../views/scan/scan-diagnostics-view.js'),
  },
  '/quick-scan': {
    name: 'quick-scan',
    title: t('quickScan.title'),
    component: () => import('../views/quick-scan-view.js'),
  },

  // Results (P1.2)
  '/results': {
    name: 'results/list',
    title: t('result.title'),
    component: () => import('../views/results/results-list-view.js'),
  },
  '/results/detail': {
    name: 'results/detail',
    title: t('result.detail'),
    component: () => import('../views/results/result-detail-view.js'),
  },
  '/results/analysis': {
    name: 'results/analysis',
    title: t('analysis.title'),
    component: () => import('../views/results/analysis-view.js'),
  },

  '/settings': {
    name: 'settings',
    component: () => import('../views/settings-view.js'),
  },

  // Teacher profile + academic context (integration plan Phase 2). Distinct
  // from /register/profile, which is the STUDENT profile.
  '/teacher/profile': {
    name: 'teacher/profile',
    title: t('teacher.title'),
    component: () => import('../views/teacher/teacher-profile-view.js'),
  },

  // Register (P0.5): records shell + dashboard, classes and class detail,
  // student register and profile, and subjects. Class detail, the register
  // grid and the profile are identified through query params (classId / roll)
  // so the router keeps its exact-pathname matching intact.
  '/register': {
    name: 'register/dashboard',
    title: t('register.dashboard'),
    component: () => import('../views/register/dashboard-view.js'),
  },
  '/register/classes': {
    name: 'register/classes',
    title: t('register.classes'),
    component: () => import('../views/register/classes-view.js'),
  },
   '/register/class': {
     name: 'register/class',
     title: t('register.class'),
     meta: { classView: true },
     component: () => import('../views/register/class-detail-view.js'),
   },
   // Class-scoped bulk student import (Task 10). Identified via the classId
   // query param so the router keeps exact-pathname matching intact.
   '/register/import': {
     name: 'register/import',
     title: t('register.import.title'),
     component: () => import('../views/register/import-view.js'),
   },
  '/register/register': {
    name: 'register/register',
    meta: { registerView: true },
    component: () => import('../views/register/register-view.js'),
  },
  '/register/profile': {
    name: 'register/profile',
    meta: { profileView: true },
    component: () => import('../views/register/profile-view.js'),
  },
  '/register/subjects': {
    name: 'register/subjects',
    title: t('register.subjects'),
    component: () => import('../views/register/subjects-view.js'),
  },
};

export default ROUTES;
