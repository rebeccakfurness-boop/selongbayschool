import { z } from 'zod';
import { isKindergartenYearLevel } from '@/lib/curriculum-year-levels';

/** Prefixes a Zod validation error with the field it came from (e.g. "dob: must be a valid date
 * (YYYY-MM-DD)") instead of the bare message alone — on a form with dozens of fields bundled into
 * one save, "Invalid" by itself doesn't say which of them broke the request. */
export function firstIssueMessage(error: z.ZodError, fallback: string): string {
  const issue = error.issues[0];
  if (!issue) return fallback;
  const path = issue.path.join('.');
  return path ? `${path}: ${issue.message}` : issue.message;
}

const name = z.string().trim().min(1, 'Name is required').max(200);
const email = z.string().trim().email('Enter a valid email address').max(320);
const phone = z.string().trim().min(1, 'Phone number is required').max(50);
const optionalText = z.string().trim().max(4000).optional().or(z.literal(''));

const MAX_MESSAGE_WORDS = 250;
function wordCount(value: string): number {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}
const maxWords = { message: `Please keep your message to ${MAX_MESSAGE_WORDS} words or fewer.` };

export const contactSchema = z.object({
  name,
  email,
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  childName: z.string().trim().max(200).optional().or(z.literal('')),
  message: z
    .string()
    .trim()
    .min(1, 'Please add a short message')
    .max(4000)
    .refine((value) => wordCount(value) <= MAX_MESSAGE_WORDS, maxWords),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const admissionsSchema = z.object({
  name,
  email,
  phone,
  childName: z.string().trim().min(1, "Child's name is required").max(200),
  childAge: z.string().trim().min(1, "Child's age is required").max(50),
  message: optionalText.refine((value) => !value || wordCount(value) <= MAX_MESSAGE_WORDS, maxWords),
  interest: z.string().trim().max(200).optional().or(z.literal('')),
});
export type AdmissionsInput = z.infer<typeof admissionsSchema>;

export const highSchoolSchema = z.object({
  name,
  email,
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  childName: z.string().trim().max(200).optional().or(z.literal('')),
  message: optionalText.refine((value) => !value || wordCount(value) <= MAX_MESSAGE_WORDS, maxWords),
});
export type HighSchoolInput = z.infer<typeof highSchoolSchema>;

export const bookingSchema = z
  .object({
    slotId: z.coerce.number().int().positive(),
    childName: z.string().trim().min(1, "Child's name is required").max(200),
    childAge: z.string().trim().min(1, "Child's age is required").max(50),
    parentName: z.string().trim().min(1, 'Parent name is required').max(200),
    parentEmail: email,
    parentPhone: phone,
    emergencyContactName: z.string().trim().min(1, 'Emergency contact name is required').max(200),
    emergencyContactPhone: z.string().trim().min(1, 'Emergency contact phone is required').max(50),
    paymentMethod: z.enum(['pay_online', 'pay_at_session', 'pack_session'], { message: 'Please choose a payment option' }),
    passId: z.coerce.number().int().positive().optional(),
  })
  .refine((data) => data.paymentMethod !== 'pack_session' || data.passId !== undefined, {
    message: 'Missing pack to use for this booking.',
    path: ['passId'],
  });

export const updateBookingStatusSchema = z.object({
  status: z.literal('paid'),
});
export type BookingInput = z.infer<typeof bookingSchema>;

export const updateActivitiesSettingsSchema = z.object({
  bookingsOpen: z.boolean().optional(),
  closedMessage: z.string().trim().max(500).nullable().optional(),
});
export type UpdateActivitiesSettingsInput = z.infer<typeof updateActivitiesSettingsSchema>;

export const availabilitySlotSchema = z.object({
  activitySlug: z.string().trim().min(1).max(100),
  activityName: z.string().trim().min(1).max(200),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  time: z.string().trim().min(1).max(50),
  capacity: z.coerce.number().int().positive().max(500),
});

const priceIDR = z.coerce.number().int('Price must be a whole number of IDR (no decimals)').nonnegative().max(1_000_000_000);

export const createActivitySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  day: z.string().trim().max(100).optional().or(z.literal('')),
  duration: z.string().trim().max(100).optional().or(z.literal('')),
  priceIDR: priceIDR.optional(),
  priceNote: z.string().trim().max(200).optional().or(z.literal('')),
  defaultTime: z.string().trim().max(50).optional().or(z.literal('')),
  defaultCapacity: z.coerce.number().int().positive().max(500).default(10),
  description: z.string().trim().min(1, 'Description is required').max(2000),
  ageGroup: z.string().trim().max(100).optional().or(z.literal('')),
  photoUrl: z.string().trim().url().max(2000).optional().or(z.literal('')),
});
export type CreateActivityInput = z.infer<typeof createActivitySchema>;

export const updateActivitySchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  day: z.string().trim().max(100).optional(),
  duration: z.string().trim().max(100).optional(),
  priceIDR: priceIDR.nullable().optional(),
  defaultTime: z.string().trim().max(50).optional(),
  defaultCapacity: z.coerce.number().int().positive().max(500).optional(),
  isActive: z.boolean().optional(),
  photoUrl: z.string().trim().url().max(2000).optional(),
  description: z.string().trim().min(1, 'Description is required').max(2000).optional(),
});
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;

export const ccaSettingsSchema = z.object({
  termLabel: z.string().trim().min(1, 'Term label is required').max(100),
  termStartDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').nullable().optional(),
  termEndDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').nullable().optional(),
  selectionOpen: z.boolean(),
});
export type CcaSettingsInput = z.infer<typeof ccaSettingsSchema>;

export const createCcaActivitySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  dayOfWeek: z.string().trim().max(100).optional().or(z.literal('')),
  defaultPriceIDR: priceIDR.default(0),
  minStudents: z.coerce.number().int().positive().max(500).nullable().optional(),
});
export type CreateCcaActivityInput = z.infer<typeof createCcaActivitySchema>;

export const updateCcaActivitySchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  dayOfWeek: z.string().trim().max(100).nullable().optional(),
  defaultPriceIDR: priceIDR.optional(),
  minStudents: z.coerce.number().int().positive().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().optional(),
});
export type UpdateCcaActivityInput = z.infer<typeof updateCcaActivitySchema>;

const ccaOptionInputSchema = z.object({
  name: z.string().trim().min(1, 'Option name is required').max(200),
  priceIDR: priceIDR,
});
export const createCcaOptionSchema = ccaOptionInputSchema;
export type CreateCcaOptionInput = z.infer<typeof createCcaOptionSchema>;
export const updateCcaOptionSchema = ccaOptionInputSchema.partial();
export type UpdateCcaOptionInput = z.infer<typeof updateCcaOptionSchema>;

export const setCcaPriceOverrideSchema = z.object({
  childId: z.coerce.number().int().positive(),
  ccaId: z.coerce.number().int().positive(),
  priceIDR: priceIDR,
});
export type SetCcaPriceOverrideInput = z.infer<typeof setCcaPriceOverrideSchema>;

const ccaSelectionItemInputSchema = z.object({
  ccaId: z.coerce.number().int().positive(),
  optionId: z.coerce.number().int().positive().nullable().optional(),
});

export const submitCcaSelectionSchema = z.object({
  childId: z.coerce.number().int().positive(),
  items: z
    .array(ccaSelectionItemInputSchema)
    .max(50)
    .refine((items) => new Set(items.map((i) => i.ccaId)).size === items.length, 'Only one selection per CCA is allowed'),
});
export type SubmitCcaSelectionInput = z.infer<typeof submitCcaSelectionSchema>;

export const toggleCcaSelectionItemSchema = z.object({
  excluded: z.boolean(),
});
export type ToggleCcaSelectionItemInput = z.infer<typeof toggleCcaSelectionItemSchema>;

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export const adminForgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});
export type AdminForgotPasswordInput = z.infer<typeof adminForgotPasswordSchema>;

export const adminResetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Missing reset token'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});
export type AdminResetPasswordInput = z.infer<typeof adminResetPasswordSchema>;

/** Accepts a plain "YYYY-MM-DD" (the normal case — every date `<input>` in the app produces this),
 * but also self-heals a couple of shapes that have broken a whole Child Card save in the past: a
 * full ISO timestamp like "2015-06-01T00:00:00.000Z" (the DATE-column-as-Date-object bug fixed in
 * db.ts's type parser — kept here too as defense in depth, since any other write path that isn't
 * covered by that parser would otherwise still hard-fail the entire form), and blank/whitespace
 * (treated as "leave unset", matching every other optional field). Anything else fails with a
 * message naming the field, instead of Zod's bare "Invalid", so a bad value is diagnosable instead
 * of just blocking the save with no clue which field caused it. */
const optionalDate = z
  .string()
  .nullable()
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    const trimmed = val.trim();
    if (trimmed === '') return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})T/);
    return isoMatch ? isoMatch[1] : trimmed;
  })
  .refine((val) => val === null || val === undefined || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: 'must be a valid date (YYYY-MM-DD)',
  });
const optionalStr = z.string().trim().max(2000).nullable().optional();

/** The ONLY schema that can move a card between board columns — used exclusively by
 * PATCH /api/admin/children/[id]/status (the drag-transition endpoint). status/isActive are
 * deliberately absent from updateChildSchema below (the general edit-form save), so dragging is
 * the only way either field changes on an existing child; see src/lib/child-lifecycle.ts for the
 * guard-rail check this schema's caller applies before an active-status transition is allowed. */
export const updateChildStatusSchema = z
  .object({
    status: z.enum(['enquiry', 'booking_waitlist', 'full_time', 'temporary', 'worldschooler', 'hybrid']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => d.status !== undefined || d.isActive !== undefined, { message: 'Nothing to update.' });
export type UpdateChildStatusInput = z.infer<typeof updateChildStatusSchema>;

/** The only way employment_status changes on an existing staff member -- called exclusively by
 * the Teacher Board's drag handler, mirroring updateChildStatusSchema above. Deliberately doesn't
 * touch admin_users.is_active (login access) -- that stays a separate, deliberate action on the
 * Staff Accounts page, not an automatic side effect of a board drag. */
export const updateStaffStatusSchema = z.object({
  status: z.enum(['applicant', 'casual_employee', 'teaching_staff', 'admin_staff', 'past_employee']),
});
export type UpdateStaffStatusInput = z.infer<typeof updateStaffStatusSchema>;

const bpjsStatusEnum = z.enum(['active', 'pending', 'inactive', 'not_applicable']).nullable().optional();

/** The Staff Card's general edit-form save -- every HR field except employment_status (set via
 * the board drag or the Staff Card's own status dropdown, see updateStaffStatusSchema) and
 * is_active (set only via Staff Accounts). */
export const updateStaffHrSchema = z.object({
  displayName: optionalStr,
  positionTitle: optionalStr,
  dob: optionalDate,
  startDate: optionalDate,
  endDate: optionalDate,
  phone: optionalStr,
  address: optionalStr,
  postalAddress: optionalStr,
  nationality: optionalStr,
  emergencyContactName: optionalStr,
  emergencyContactPhone: optionalStr,
  cvUrl: optionalStr,
  contractUrl: optionalStr,
  qualifications: optionalStr,
  visaStatus: optionalStr,
  kitasNumber: optionalStr,
  kitasExpiry: optionalDate,
  passportCopyUrl: optionalStr,
  npwpNumber: optionalStr,
  taxStatus: optionalStr,
  npwpUrl: optionalStr,
  nationalIdUrl: optionalStr,
  familyCardUrl: optionalStr,
  bpjsKesehatanNumber: optionalStr,
  bpjsKesehatanStatus: bpjsStatusEnum,
  bpjsKetenagakerjaanNumber: optionalStr,
  bpjsKetenagakerjaanStatus: bpjsStatusEnum,
  bankName: optionalStr,
  bankAccountNumber: optionalStr,
  bankAccountName: optionalStr,
  hrNotes: optionalStr,
});
export type UpdateStaffHrInput = z.infer<typeof updateStaffHrSchema>;

export const addProfessionalDevelopmentSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300),
  provider: optionalStr,
  startDate: optionalDate,
  endDate: optionalDate,
  status: z.enum(['upcoming', 'completed', 'cancelled']).default('upcoming'),
  notes: optionalStr,
});
export type AddProfessionalDevelopmentInput = z.infer<typeof addProfessionalDevelopmentSchema>;

const payslipAmount = z.coerce.number().nonnegative('Must be zero or more').max(1_000_000_000);
const payslipDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be a valid date');

export const generatePayslipSchema = z
  .object({
    periodLabel: z.string().trim().min(1, 'Period is required').max(100),
    periodStart: payslipDate,
    periodEnd: payslipDate,
    basicSalary: payslipAmount,
    housingAllowance: payslipAmount.default(0),
    pph21Deduction: payslipAmount.default(0),
    loanDeduction: payslipAmount.default(0),
    jkkRatePercent: z.coerce.number().min(0, 'Must be zero or more').max(10, 'That looks too high for a JKK rate').default(0.24),
  })
  .refine((v) => v.periodEnd >= v.periodStart, { message: 'Period end must be on or after period start', path: ['periodEnd'] });
export type GeneratePayslipInput = z.infer<typeof generatePayslipSchema>;

export const verifyPayslipDobSchema = z.object({
  dob: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter your date of birth'),
});
export type VerifyPayslipDobInput = z.infer<typeof verifyPayslipDobSchema>;

export const createStaffLunchOrderSchema = z.object({
  ownLunch: z.boolean().optional(),
  nasiBungkus: z.boolean().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  monday: z.boolean().optional(),
  tuesday: z.boolean().optional(),
  wednesday: z.boolean().optional(),
  thursday: z.boolean().optional(),
  friday: z.boolean().optional(),
  lunchSize: z.enum(['normal', 'large']).optional(),
  foodPreference: optionalStr,
  allergiesNotes: optionalStr,
});
export type CreateStaffLunchOrderInput = z.infer<typeof createStaffLunchOrderSchema>;

export const updateChildSchema = z.object({
  programme: optionalStr,
  classBand: z.enum(['early_years', 'kindergarten', 'primary', 'secondary']).nullable().optional(),
  className: optionalStr,
  scheduleType: z.enum(['on_site', 'hybrid', 'home_schooling']).nullable().optional(),
  childFullName: z.string().trim().min(1).max(200).optional(),
  childNickname: optionalStr,
  dob: optionalDate,
  gender: optionalStr,
  nationality: optionalStr,
  enrolmentDate: optionalDate,
  exitDate: optionalDate,
  parent1Name: optionalStr,
  parent1Relationship: optionalStr,
  parent1Nationality: optionalStr,
  parent2Name: optionalStr,
  parent2Relationship: optionalStr,
  parent2Nationality: optionalStr,
  siblingsAtSchool: optionalStr,
  siblingDiscountTier: optionalStr,
  tuitionPlan: optionalStr,
  paymentStatus: optionalStr,
  emergencyContactName: optionalStr,
  emergencyContactPhone: optionalStr,
  allergiesMedicalNotes: optionalStr,
  dietaryRequirements: optionalStr,
  religion: optionalStr,
  homeLanguage: optionalStr,
  primaryContactEmail: optionalStr,
  primaryContactPhone: optionalStr,
  nisnRequestSigned: z.boolean().optional(),
  nisnRequestDate: optionalDate,
  nisnNumber: optionalStr,
  liabilityFormSigned: z.boolean().optional(),
  liabilityFormDate: optionalDate,
  photographySigned: z.boolean().optional(),
  photographyConsent: optionalStr,
  photographyFormDate: optionalDate,
  pickupAuthorizationSigned: z.boolean().optional(),
  authorizedPickupPersons: optionalStr,
  pickupFormDate: optionalDate,
  behavioralFormSigned: z.boolean().optional(),
  behavioralFormDate: optionalDate,
  financialAgreementSigned: z.boolean().optional(),
  financialAgreementDate: optionalDate,
  parentProtectionAddendumSigned: z.boolean().optional(),
  dataConsentSigned: z.boolean().optional(),
  passportCopyUrl: optionalStr,
  visaStatus: optionalStr,
  kitasCopyUrl: optionalStr,
  birthCertificateUrl: optionalStr,
  familyCardUrl: optionalStr,
  previousSchool: optionalStr,
  lunchOption: optionalStr,
  photoUrl: optionalStr,
  classroomStudentEmail: optionalStr,
  enrollmentType: z.enum(['regular', 'activities_only']).optional(),
  onlineLearningEnabled: z.boolean().optional(),
  ccaEnabled: z.boolean().optional(),
});
export type UpdateChildInput = z.infer<typeof updateChildSchema>;

export const dayOfWeekEnum = z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);

const timeOfDay = z.string().trim().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Use HH:MM');

export const addOnlineScheduleSlotSchema = z
  .object({
    curriculumTermId: z.coerce.number().int().positive(),
    dayOfWeek: dayOfWeekEnum,
    startTime: timeOfDay,
    endTime: timeOfDay,
    label: optionalStr,
  })
  .refine((d) => d.endTime > d.startTime, { message: 'End time must be after start time.' });
export type AddOnlineScheduleSlotInput = z.infer<typeof addOnlineScheduleSlotSchema>;

/** status/isActive are here (creation) and in updateChildStatusSchema (drag) but nowhere in
 * updateChildSchema (the general edit-form save) — a brand-new record needs a starting status,
 * same as it needs a starting name, but once created the only way either field changes again is
 * dragging the card. */
export const createChildSchema = updateChildSchema.extend({
  childFullName: z.string().trim().min(1, "Child's full name is required").max(200),
  status: z.enum(['enquiry', 'booking_waitlist', 'full_time', 'temporary', 'worldschooler', 'hybrid']).optional(),
  isActive: z.boolean().optional(),
});
export type CreateChildInput = z.infer<typeof createChildSchema>;

/** What a parent/guardian may edit on their own linked child, via /api/account/children/[id] —
 * deliberately a much smaller field set than updateChildSchema. Enrollment status, class,
 * programme, and every financial field are absent on purpose (never parent-editable, regardless
 * of what's shown read-only on the card); zod drops any other key a client sends rather than
 * erroring, so this list is the actual security boundary, not just a UI nicety. */
export const updateOwnChildSchema = z.object({
  primaryContactEmail: optionalStr,
  primaryContactPhone: optionalStr,
  emergencyContactName: optionalStr,
  emergencyContactPhone: optionalStr,
  allergiesMedicalNotes: optionalStr,
  dietaryRequirements: optionalStr,
  lunchOption: optionalStr,
  homeLanguage: optionalStr,
  previousSchool: optionalStr,
  photoUrl: optionalStr,
  passportCopyUrl: optionalStr,
  kitasCopyUrl: optionalStr,
  birthCertificateUrl: optionalStr,
  familyCardUrl: optionalStr,
});
export type UpdateOwnChildInput = z.infer<typeof updateOwnChildSchema>;

const socialRating = z.enum(['C', 'U', 'S']).nullable().optional();

export const learningProfileSubjectSchema = z.object({
  subjectArea: z.string().trim().min(1).max(200),
  subSubject: z.string().trim().max(200).nullable().optional(),
  achievement: z.enum(['outstanding', 'high', 'expected', 'basic', 'limited']).nullable().optional(),
  effort: z.enum(['high', 'satisfactory', 'low']).nullable().optional(),
  teacherComment: z.string().trim().max(4000).nullable().optional(),
  teacherName: z.string().trim().max(200).nullable().optional(),
});

export const upsertLearningProfileSchema = z.object({
  termLabel: z.string().trim().min(1, 'Term is required').max(100),
  gradeLabel: z.string().trim().max(100).nullable().optional(),
  homeroomTeacherName: z.string().trim().max(200).nullable().optional(),
  generalComment: z.string().trim().max(4000).nullable().optional(),
  wholeDaysAbsent: z.string().trim().max(200).nullable().optional(),
  partialDaysAbsent: z.string().trim().max(200).nullable().optional(),
  extraActivities: z.string().trim().max(2000).nullable().optional(),
  positiveAttitude: socialRating,
  respectsRightsOfOthers: socialRating,
  respectsClassSchoolRules: socialRating,
  worksWellIndependently: socialRating,
  showsInitiativeEnthusiasm: socialRating,
  helpsEncouragesOthers: socialRating,
  subjects: z.array(learningProfileSubjectSchema).max(50),
});
export type UpsertLearningProfileInput = z.infer<typeof upsertLearningProfileSchema>;

export const updateLearningProfileStatusSchema = z.object({
  status: z.enum(['draft', 'approved']),
  // Both optional: only sent the first time an admin approves a report with no stored signature
  // yet (see /api/admin/learning-profiles/[id]/status) -- every approval after that reuses the
  // signature already saved on the admin's own account.
  signatureDataUrl: z
    .string()
    .trim()
    .min(1)
    .refine((v) => v.startsWith('data:image/'), { message: 'Invalid signature.' })
    .optional(),
  signedByName: z.string().trim().min(1).max(200).optional(),
});
export type UpdateLearningProfileStatusInput = z.infer<typeof updateLearningProfileStatusSchema>;

export const upsertLessonPlanSchema = z.object({
  className: z.string().trim().min(1, 'Class is required').max(100),
  weekLabel: z.string().trim().min(1, 'Week is required').max(100),
  subject: z.string().trim().max(200).nullable().optional(),
  title: z.string().trim().min(1, 'Title is required').max(300),
  description: z.string().trim().max(4000).nullable().optional(),
});
export type UpsertLessonPlanInput = z.infer<typeof upsertLessonPlanSchema>;

const TIME_HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export const dutyRosterEntrySchema = z
  .object({
    adminUserId: z.coerce.number().int().positive(),
    dutyType: z.enum([
      'welcome_to_school',
      'break_duty',
      'lunch_duty',
      'cca_supervision',
      'non_contact_admin',
      'online_teaching_duty',
      'kindergarten_teaching',
      'primary_teaching',
      'secondary_teaching',
      'all_staff_meeting',
      'cleaning_duty',
      'other',
    ]),
    dayOfWeek: z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']),
    startTime: z.string().trim().regex(TIME_HHMM, 'Use HH:MM'),
    endTime: z.string().trim().regex(TIME_HHMM, 'Use HH:MM'),
    label: z.string().trim().max(200).nullable().optional(),
    location: z.string().trim().max(200).nullable().optional(),
  })
  .refine((v) => v.endTime > v.startTime, { message: 'End time must be after start time', path: ['endTime'] });
export type DutyRosterEntryInput = z.infer<typeof dutyRosterEntrySchema>;

export const classScheduleSchema = z
  .object({
    className: z.string().trim().min(1, 'Class is required').max(100),
    subject: z.string().trim().min(1, 'Subject is required').max(200),
    teacherId: z.coerce.number().int().positive().nullable().optional(),
    dayOfWeek: z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']),
    startTime: z.string().trim().regex(TIME_HHMM, 'Use HH:MM'),
    endTime: z.string().trim().regex(TIME_HHMM, 'Use HH:MM'),
    format: z.enum(['online', 'in_person']),
    locationOrLink: z.string().trim().max(500).nullable().optional(),
  })
  .refine((v) => v.endTime > v.startTime, { message: 'End time must be after start time', path: ['endTime'] });
export type ClassScheduleInput = z.infer<typeof classScheduleSchema>;

/** Every field optional (a PATCH merges onto the existing row) -- which fields a given caller is
 * actually allowed to touch is a role check in the route handler, not this schema: admins can send
 * any of these, teachers only meetLink/lessonPlanId (see /api/admin/class-schedule/[id] PATCH). */
export const updateClassScheduleSchema = z.object({
  subject: z.string().trim().min(1, 'Subject is required').max(200).optional(),
  teacherId: z.coerce.number().int().positive().nullable().optional(),
  dayOfWeek: z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']).optional(),
  startTime: z.string().trim().regex(TIME_HHMM, 'Use HH:MM').optional(),
  endTime: z.string().trim().regex(TIME_HHMM, 'Use HH:MM').optional(),
  format: z.enum(['online', 'in_person']).optional(),
  locationOrLink: z.string().trim().max(500).nullable().optional(),
  meetLink: z.string().trim().max(2000).nullable().optional(),
  lessonPlanId: z.coerce.number().int().positive().nullable().optional(),
});

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export const academicTermSchema = z
  .object({
    label: z.string().trim().min(1, 'Label is required').max(200),
    startDate: z.string().trim().regex(DATE_ONLY, 'Enter a valid start date'),
    endDate: z.string().trim().regex(DATE_ONLY, 'Enter a valid end date'),
  })
  .refine((v) => v.endDate >= v.startDate, { message: 'End date must be on or after the start date', path: ['endDate'] });
export type AcademicTermInput = z.infer<typeof academicTermSchema>;

export const academicCalendarExceptionSchema = z
  .object({
    label: z.string().trim().min(1, 'Label is required').max(200),
    startDate: z.string().trim().regex(DATE_ONLY, 'Enter a valid start date'),
    endDate: z.string().trim().regex(DATE_ONLY, 'Enter a valid end date'),
    exceptionType: z.enum(['public_holiday', 'school_holiday']),
  })
  .refine((v) => v.endDate >= v.startDate, { message: 'End date must be on or after the start date', path: ['endDate'] });
export type AcademicCalendarExceptionInput = z.infer<typeof academicCalendarExceptionSchema>;
export type UpdateClassScheduleInput = z.infer<typeof updateClassScheduleSchema>;

export const createWorkSampleSchema = z.object({
  childId: z.coerce.number().int().positive(),
  title: z.string().trim().min(1, 'Title is required').max(300),
  fileUrl: z.string().trim().url().max(2000),
});
export type CreateWorkSampleInput = z.infer<typeof createWorkSampleSchema>;

export const createPhotoFeedItemSchema = z.object({
  fileUrl: z.string().trim().url().max(2000),
  caption: z.string().trim().max(1000).nullable().optional(),
  className: z.string().trim().max(100).nullable().optional(),
  childIds: z.array(z.coerce.number().int().positive()).max(20).default([]),
});
export type CreatePhotoFeedItemInput = z.infer<typeof createPhotoFeedItemSchema>;

export const createResourceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300),
  description: z.string().trim().max(2000).nullable().optional(),
  fileUrl: z.string().trim().url().max(2000),
  classBand: z.enum(['early_years', 'kindergarten', 'primary', 'secondary']).nullable().optional(),
});
export type CreateResourceInput = z.infer<typeof createResourceSchema>;

export const createSchoolPolicySchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300),
  description: z.string().trim().max(2000).nullable().optional(),
  fileUrl: z.string().trim().url().max(2000),
  sortOrder: z.coerce.number().int().optional(),
});
export type CreateSchoolPolicyInput = z.infer<typeof createSchoolPolicySchema>;

export const FEEDBACK_CATEGORIES = [
  'child_safety_safeguarding',
  'bullying_behavioral',
  'health_medical',
  'facilities_environment',
  'staff_conduct',
  'academic_teaching',
  'communication_admin',
  'other',
] as const;

export const createParentFeedbackSchema = z.object({
  childId: z.coerce.number().int().positive().nullable().optional(),
  category: z.enum(FEEDBACK_CATEGORIES),
  description: z.string().trim().min(10, 'Please give a few more details.').max(4000),
  desiredOutcome: z.string().trim().max(2000).nullable().optional(),
  urgent: z.boolean().optional(),
  photoUrls: z.array(z.string().trim().url()).max(20).optional().default([]),
});
export type CreateParentFeedbackInput = z.infer<typeof createParentFeedbackSchema>;

export const updateParentFeedbackSchema = z.object({
  status: z.enum(['new', 'in_review', 'resolved']).optional(),
  adminNotes: z.string().trim().max(4000).nullable().optional(),
  isRead: z.boolean().optional(),
});
export type UpdateParentFeedbackInput = z.infer<typeof updateParentFeedbackSchema>;

export const INCIDENT_TYPES = ['hazard', 'child_incident', 'first_aid_injury', 'near_miss'] as const;
export const INJURY_SEVERITIES = ['none', 'minor', 'moderate', 'severe'] as const;

export const createIncidentReportSchema = z.object({
  incidentType: z.enum(INCIDENT_TYPES),
  childId: z.coerce.number().int().positive().nullable().optional(),
  className: z.string().trim().max(100).nullable().optional(),
  location: z.string().trim().max(300).nullable().optional(),
  occurredAt: z.string().trim().min(1, 'Please enter when this happened.'),
  description: z.string().trim().min(10, 'Please give a few more details.').max(4000),
  actionTaken: z.string().trim().max(2000).nullable().optional(),
  witnesses: z.string().trim().max(1000).nullable().optional(),
  injurySeverity: z.enum(INJURY_SEVERITIES).nullable().optional(),
  followUpRequired: z.boolean().optional(),
  parentNotified: z.boolean().optional(),
  photoUrls: z.array(z.string().trim().url()).max(20).optional().default([]),
});
export type CreateIncidentReportInput = z.infer<typeof createIncidentReportSchema>;

export const updateIncidentReportSchema = z.object({
  status: z.enum(['open', 'in_review', 'closed']).optional(),
  adminNotes: z.string().trim().max(4000).nullable().optional(),
  isRead: z.boolean().optional(),
});
export type UpdateIncidentReportInput = z.infer<typeof updateIncidentReportSchema>;

export const upsertCurriculumUnitSchema = z.object({
  className: z.string().trim().min(1, 'Class is required').max(100),
  termLabel: z.string().trim().min(1, 'Term is required').max(100),
  unitTitle: z.string().trim().min(1, 'Unit title is required').max(300),
  description: z.string().trim().max(4000).nullable().optional(),
});
export type UpsertCurriculumUnitInput = z.infer<typeof upsertCurriculumUnitSchema>;

export const linkGuardianSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  relationship: z.string().trim().max(100).nullable().optional(),
});
export type LinkGuardianInput = z.infer<typeof linkGuardianSchema>;

export const invoiceLineItemSchema = z.object({
  description: z.string().trim().min(1, 'Description is required').max(500),
  // Zero quantity/price is a valid, deliberate "informational" line item (e.g. "Lunches -
  // provided by parents") — matches how the real invoice template shows some rows with no
  // qty/price/total at all, rather than needing a separate freeform notes field for that.
  quantity: z.coerce.number().min(0).max(10000),
  unitPrice: z.coerce.number().int('Price must be a whole number of IDR').nonnegative().max(1_000_000_000),
  // Whether this specific line item counts toward the child's discountPercent below -- on by
  // default so a line item admin never touches keeps behaving the way the old child-wide discount
  // did. Lets e.g. a sibling discount cover tuition but not a one-off excursion fee on the same
  // invoice.
  discountEligible: z.boolean().default(true),
});

export const invoiceChildSchema = z.object({
  childId: z.coerce.number().int().positive(),
  // Admin-entered, per child, on every invoice this child appears on -- not computed from sibling
  // position. Covers a sibling discount (the usual case) but isn't restricted to one; any other
  // discount admin wants to apply (hardship, staff, promotional) goes through this same field.
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  lineItems: z.array(invoiceLineItemSchema).min(1, 'Each child needs at least one line item'),
});

export const createInvoiceSchema = z.object({
  invoiceType: z.enum(['tuition', 'activity']),
  billedToName: z.string().trim().min(1, 'Billed-to name is required').max(200),
  issueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid issue date'),
  notes: z.string().trim().max(2000).nullable().optional(),
  children: z.array(invoiceChildSchema).min(1, 'At least one child is required'),
});
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;

export const updateInvoiceStatusSchema = z.object({
  status: z.enum(['paid', 'outstanding', 'cancelled']),
});
export type UpdateInvoiceStatusInput = z.infer<typeof updateInvoiceStatusSchema>;

export const attachInvoiceProofOfPaymentSchema = z.object({
  proofOfPaymentUrl: z.string().trim().url('Enter a valid URL').max(2000),
});
export type AttachInvoiceProofOfPaymentInput = z.infer<typeof attachInvoiceProofOfPaymentSchema>;

export const createCreditNoteSchema = z.object({
  childId: z.coerce.number().int().positive(),
  // The invoice this credit relates to (e.g. the one being partially refunded) -- purely for
  // record-keeping/context, not the invoice it will later be applied against.
  originalInvoiceId: z.coerce.number().int().positive().nullable().optional(),
  kind: z.enum(['refund', 'credit_hold']),
  amountIdr: z.coerce.number().int('Amount must be a whole number of IDR').positive().max(1_000_000_000),
  reason: z.string().trim().min(1, 'Reason is required').max(1000),
});
export type CreateCreditNoteInput = z.infer<typeof createCreditNoteSchema>;

export const applyCreditNoteSchema = z.object({
  invoiceId: z.coerce.number().int().positive(),
  amountIdr: z.coerce.number().int('Amount must be a whole number of IDR').positive().max(1_000_000_000),
});
export type ApplyCreditNoteInput = z.infer<typeof applyCreditNoteSchema>;

export const creditNoteActionSchema = z.object({
  action: z.enum(['mark_refunded', 'cancel']),
});
export type CreditNoteActionInput = z.infer<typeof creditNoteActionSchema>;

export const sendInvoiceRemittanceSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});
export type SendInvoiceRemittanceInput = z.infer<typeof sendInvoiceRemittanceSchema>;

export const signComplianceFormSchema = z.object({
  signedByName: z.string().trim().min(1, 'Signed-by name is required').max(200),
  signatureDataUrl: z
    .string()
    .trim()
    .regex(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/, 'Invalid signature image'),
});
export type SignComplianceFormInput = z.infer<typeof signComplianceFormSchema>;

export const sendComplianceFormSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

export const letterOfOfferSchema = z.object({
  childId: z.coerce.number().int().positive(),
  startDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid start date'),
  programme: z.string().trim().max(200).nullable().optional(),
  className: z.string().trim().max(200).nullable().optional(),
  tuitionPlan: z.string().trim().max(500).nullable().optional(),
  feesNote: z.string().trim().max(2000).nullable().optional(),
  additionalTerms: z.string().trim().max(4000).nullable().optional(),
});
export type LetterOfOfferInput = z.infer<typeof letterOfOfferSchema>;

export const updateLetterOfOfferSchema = letterOfOfferSchema.omit({ childId: true });

export const sendLetterOfOfferSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

export const acceptLetterOfOfferSchema = z.object({
  acceptedByName: z.string().trim().min(1, 'Enter your name').max(200),
});

export const scheduleMeetingSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

/** "Send off-boarding letter" — a single admin action (create + send), unlike Letter of Offer,
 * since there's no per-family content to draft/edit first: the letter is fixed copy plus the exit
 * survey link. */
export const sendOffboardingLetterSchema = z.object({
  childId: z.coerce.number().int().positive(),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

/** Manual "Send now" override on the Child Card — same create-or-resend semantics as the cron job
 * (see recordWelcomeLetterSent in welcome-letters.ts), just triggered by an admin instead of the
 * schedule. */
export const sendWelcomeLetterSchema = z.object({
  childId: z.coerce.number().int().positive(),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

export const submitOffboardingSurveySchema = z.object({
  completedByName: z.string().trim().min(1, 'Enter your name').max(200),
  experienceRating: z.coerce.number().int().min(1, 'Choose a rating').max(5),
  recommendScore: z.coerce.number().int().min(0, 'Choose a score').max(10),
  marketingConsent: z.boolean(),
  feedbackText: z.string().trim().max(4000).nullable().optional(),
});

export const bookMeetingSlotSchema = z.object({
  startIso: z.string().trim().datetime({ message: 'Choose a valid time slot' }),
  format: z.enum(['in_person', 'video']),
  bookedByName: z.string().trim().min(1, 'Enter your name').max(200),
});

const lunchWeekdaysSchema = z
  .object({
    monday: z.boolean(),
    tuesday: z.boolean(),
    wednesday: z.boolean(),
    thursday: z.boolean(),
    friday: z.boolean(),
  })
  .refine((d) => d.monday || d.tuesday || d.wednesday || d.thursday || d.friday, { message: 'Select at least one day' });

export const createLunchOrderSchema = z
  .object({
    childId: z.coerce.number().int().positive(),
    startDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid start date'),
    endDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid end date'),
    weekdays: lunchWeekdaysSchema,
    lunchSize: z.enum(['normal', 'large']),
    foodPreference: z.string().trim().max(1000).nullable().optional(),
    allergiesNotes: z.string().trim().max(1000).nullable().optional(),
  })
  .refine((d) => d.endDate >= d.startDate, { message: 'End date must be on or after the start date', path: ['endDate'] });
export type CreateLunchOrderInput = z.infer<typeof createLunchOrderSchema>;

export const bringOwnLunchSchema = z.object({
  childId: z.coerce.number().int().positive(),
});

export const setScheduleNotificationPrefSchema = z.object({
  childId: z.coerce.number().int().positive(),
  enabled: z.boolean(),
});

export const updateLunchSettingsSchema = z.object({
  supplierName: z.string().trim().max(300).optional(),
  supplierEmail: z
    .string()
    .trim()
    .toLowerCase()
    .max(320)
    .optional()
    .refine((v) => !v || z.string().email().safeParse(v).success, { message: 'Enter a valid email address' }),
  payableTo: z.string().trim().max(300).optional(),
  bankName: z.string().trim().max(300).optional(),
  accountNumber: z.string().trim().max(100).optional(),
  accountName: z.string().trim().max(300).optional(),
  swiftCode: z.string().trim().max(50).optional(),
  bankAddress: z.string().trim().max(500).nullable().optional(),
  bankCode: z.string().trim().max(50).nullable().optional(),
  branchCode: z.string().trim().max(50).nullable().optional(),
  clearingCode: z.string().trim().max(50).nullable().optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  invoiceDueDays: z.coerce.number().int().min(0).max(365).optional(),
  normalPriceIdr: z.coerce.number().int().min(0).optional(),
  largePriceIdr: z.coerce.number().int().min(0).optional(),
});
export type UpdateLunchSettingsInput = z.infer<typeof updateLunchSettingsSchema>;

export const updateSchoolSettingsSchema = z.object({
  payableTo: z.string().trim().min(1).max(300).optional(),
  bankName: z.string().trim().min(1).max(300).optional(),
  accountNumber: z.string().trim().min(1).max(100).optional(),
  accountName: z.string().trim().min(1).max(300).optional(),
  swiftCode: z.string().trim().min(1).max(50).optional(),
  bankAddress: z.string().trim().max(500).nullable().optional(),
  bankCode: z.string().trim().max(50).nullable().optional(),
  branchCode: z.string().trim().max(50).nullable().optional(),
  clearingCode: z.string().trim().max(50).nullable().optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  invoiceDueDays: z.coerce.number().int().min(0).max(365).optional(),
  academicCalendarPdfUrl: z.string().trim().url('Enter a valid URL').max(2000).optional(),
});
export type UpdateSchoolSettingsInput = z.infer<typeof updateSchoolSettingsSchema>;

export const studentLoginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required').max(100),
  password: z.string().min(1, 'Password is required'),
});
export type StudentLoginInput = z.infer<typeof studentLoginSchema>;

export const adminChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(200),
});
export type AdminChangePasswordInput = z.infer<typeof adminChangePasswordSchema>;

export const customerSignupSchema = z.object({
  email,
  name: z.string().trim().min(1, 'Name is required').max(200),
  phone: z.string().trim().max(50).optional().or(z.literal('')),
});
export type CustomerSignupInput = z.infer<typeof customerSignupSchema>;

export const customerLoginSchema = z.object({
  email,
});
export type CustomerLoginInput = z.infer<typeof customerLoginSchema>;

export const customerVerifyCodeSchema = z.object({
  email,
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code from your email'),
});
export type CustomerVerifyCodeInput = z.infer<typeof customerVerifyCodeSchema>;

export const passPurchaseSchema = z.object({
  childName: z.string().trim().min(1, "Child's name is required").max(200),
  paymentMethod: z.enum(['pay_online', 'pay_at_session'], { message: 'Please choose a payment method' }),
});
export type PassPurchaseInput = z.infer<typeof passPurchaseSchema>;

export const emergencyContactSchema = z.object({
  emergencyContactName: z.string().trim().min(1, 'Emergency contact name is required').max(200),
  emergencyContactPhone: z.string().trim().min(1, 'Emergency contact phone is required').max(50),
});
export type EmergencyContactInput = z.infer<typeof emergencyContactSchema>;

const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date');

export const enrolmentSchema = z.object({
  studentName: z.string().trim().min(1, "Student's name is required").max(200),
  studentDob: isoDate,
  previousSchool: optionalText,
  previousGrade: z.string().trim().max(100).optional().or(z.literal('')),
  siblingsAttending: optionalText,

  startDate: isoDate,
  enrolmentLength: z.enum(['1_week', '1_month', '1_term', 'full_year', 'ongoing', 'other'], {
    message: 'Please choose the length of enrolment',
  }),
  enrolmentLengthOther: z.string().trim().max(200).optional().or(z.literal('')),

  kitasStatus: z.enum(['has_kitas', 'in_progress', 'not_applicable', 'other'], {
    message: "Please choose the student's KITAS status",
  }),
  kitasNotes: optionalText,
  passportNumber: z.string().trim().max(100).optional().or(z.literal('')),
  passportNationality: z.string().trim().max(100).optional().or(z.literal('')),
  passportExpiry: isoDate.optional().or(z.literal('')),

  photographyConsent: z.enum(['yes', 'no'], { message: 'Please choose a photography consent option' }),
  medicalConditions: optionalText,
  allergies: optionalText,

  lunchOption: z.enum(['bring_own', 'godspeed', 'other'], { message: 'Please choose a lunch option' }),
  lunchOtherNotes: optionalText,

  shuttleService: z.enum(['yes', 'no'], { message: 'Please choose whether you need the shuttle service' }),

  emergencyContactName: z.string().trim().min(1, 'Emergency contact name is required').max(200),
  emergencyContactPhone: z.string().trim().min(1, 'Emergency contact phone is required').max(50),
  authorizedPickup: optionalText,

  parentName: z.string().trim().min(1, "Parent/guardian name is required").max(200),
  parentEmail: email,
  parentWhatsapp: phone,
});
export type EnrolmentInput = z.infer<typeof enrolmentSchema>;

// --- Attendance ---

const attendanceCheckBase = z.object({
  // coerce, not number: children.id/activities.id are BIGINT columns, which the Postgres driver
  // returns as strings (to avoid precision loss past Number.MAX_SAFE_INTEGER) — every ID prop
  // passed down from a server-fetched row is therefore a string at runtime despite its `number`
  // TS type, same as every other childId schema in this file (see z.coerce.number() above).
  childId: z.coerce.number().int().positive(),
  eventType: z.enum(['check_in', 'check_out']),
  sessionType: z.enum(['daily', 'activity']),
  activityId: z.coerce.number().int().positive().nullable().optional(),
});

/** Shared shape for both the kiosk (no session) and the parent portal (session-scoped) check
 * routes — an 'activity' session requires an activityId, a 'daily' one must not carry one, so the
 * roster and the request always agree on what's being recorded. A signature is always required
 * here (that's the whole point of this schema vs. adminAttendanceCorrectionSchema below, which is
 * the signature-free admin override) — drawn on a <canvas> and shipped as a PNG data URL, same
 * format as the existing compliance-form signatures.
 * `signedByName` is optional at the schema level: the kiosk route requires it explicitly (there's
 * no login to fall back on), while the parent-portal route ignores whatever's sent and fills it in
 * itself from the logged-in customer's own name — never trusting the client for that. */
export const attendanceCheckSchema = attendanceCheckBase
  .extend({
    signatureDataUrl: z
      .string()
      .trim()
      .min(1, 'A signature is required')
      .refine((v) => v.startsWith('data:image/'), { message: 'Invalid signature.' }),
    signedByName: z.string().trim().max(200).optional(),
  })
  .refine((d) => (d.sessionType === 'activity' ? d.activityId != null : d.activityId == null), {
    message: 'Activity check-ins require an activity; daily check-ins must not include one.',
    path: ['activityId'],
  });
export type AttendanceCheckInput = z.infer<typeof attendanceCheckSchema>;

/** The kiosk's own admin-override check-in/out (/api/kiosk/admin-check) — same shape as
 * attendanceCheckSchema minus the signature, since the whole point is skipping it. Distinct from
 * adminAttendanceCorrectionSchema below: that one is for the Child Card's backdated corrections
 * (childId from the URL, a chosen occurredAt); this one is "right now, from the gate", with
 * childId in the body since the kiosk isn't scoped to one child's page. */
export const kioskAdminCheckSchema = attendanceCheckBase.refine(
  (d) => (d.sessionType === 'activity' ? d.activityId != null : d.activityId == null),
  { message: 'Activity check-ins require an activity; daily check-ins must not include one.', path: ['activityId'] }
);
export type KioskAdminCheckInput = z.infer<typeof kioskAdminCheckSchema>;

export const linkChildSearchSchema = z.object({
  childFullName: z.string().trim().min(1, "Enter your child's full name").max(200),
  dob: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date of birth'),
});
export type LinkChildSearchInput = z.infer<typeof linkChildSearchSchema>;

export const linkChildRequestSchema = z.object({
  childId: z.coerce.number().int().positive(),
  relationship: z.string().trim().max(100).optional(),
});
export type LinkChildRequestInput = z.infer<typeof linkChildRequestSchema>;

export const reviewGuardianRequestSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
});
export type ReviewGuardianRequestInput = z.infer<typeof reviewGuardianRequestSchema>;

// childId omitted: the correction route (/api/admin/children/[id]/attendance) always takes it
// from the URL param, never the body.
export const adminAttendanceCorrectionSchema = attendanceCheckBase.omit({ childId: true }).extend({
  occurredAt: z.string().trim().min(1, 'Enter a date and time'),
});

// --- Staff Attendance ---

/** No signature, no childId/sessionType/activityId -- a staff member checking themselves in is
 * already logged in (that session IS the proof of who), and staff don't have a separate
 * "activity" attendance concept the way students do. adminUserId always comes from the session
 * for a self check, never the body -- see staffAttendanceCorrectionSchema below for the one place
 * a different staff id is named explicitly (an admin's correction to someone else's record, and
 * even there it comes from the URL param, not the body). */
export const staffAttendanceCheckSchema = z.object({
  eventType: z.enum(['check_in', 'check_out']),
});
export type StaffAttendanceCheckInput = z.infer<typeof staffAttendanceCheckSchema>;

export const staffAttendanceCorrectionSchema = staffAttendanceCheckSchema.extend({
  occurredAt: z.string().trim().min(1, 'Enter a date and time'),
});
export type StaffAttendanceCorrectionInput = z.infer<typeof staffAttendanceCorrectionSchema>;

// --- Budget Tracker ---

// A ceiling on any single revenue/expense figure, generous enough to never block a real school
// transaction but tight enough to catch the kind of garbled/misparsed number (an account number
// or OCR garbage mistaken for an amount) that would otherwise sail through unchecked and silently
// blow out "Cash on hand" -- these fields previously had no upper bound at all, which is exactly
// how a 17-digit value once got into a transaction/opening-cash figure undetected.
const MAX_TRANSACTION_IDR = 10_000_000_000; // 10 billion IDR (~USD 650k) per transaction
const budgetAmountIdr = z.coerce
  .number()
  .int('Whole rupiah only')
  .positive('Enter an amount greater than 0')
  .max(MAX_TRANSACTION_IDR, `That looks too large for a single transaction (max ${MAX_TRANSACTION_IDR.toLocaleString('en-US')} IDR) -- check for a typo.`);

export const logRevenueSchema = z.object({
  entryDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date'),
  amountIdr: budgetAmountIdr,
  payerSource: z.string().trim().min(1, 'Enter who this is from').max(300),
  description: optionalStr,
  paymentMethod: z.enum(['bank_transfer', 'cash'], { message: 'Choose a payment method' }),
  receiptUrl: z.string().trim().url().nullable().optional(),
});
export type LogRevenueInput = z.infer<typeof logRevenueSchema>;

export const logExpenseSchema = z.object({
  entryDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date'),
  amountIdr: budgetAmountIdr,
  categoryId: z.coerce.number().int().positive('Choose a category'),
  vendorDescription: z.string().trim().min(1, 'Enter a vendor or description').max(300),
  authorizedBy: z.string().trim().min(1, 'Enter who authorized or made this purchase').max(200),
  receiptUrl: z.string().trim().url().nullable().optional(),
});
export type LogExpenseInput = z.infer<typeof logExpenseSchema>;

export const matchRevenueToInvoiceSchema = z.object({
  invoiceId: z.coerce.number().int().positive('Choose an invoice'),
});
export type MatchRevenueToInvoiceInput = z.infer<typeof matchRevenueToInvoiceSchema>;

export const createBudgetCategorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a category name').max(200),
  monthlyBudgetIdr: z.coerce.number().int().min(0, 'Enter 0 or more').max(MAX_TRANSACTION_IDR, 'That looks too large -- check for a typo.').default(0),
});
export type CreateBudgetCategoryInput = z.infer<typeof createBudgetCategorySchema>;

export const updateBudgetCategorySchema = z.object({
  monthlyBudgetIdr: z.coerce.number().int().min(0, 'Enter 0 or more').max(MAX_TRANSACTION_IDR, 'That looks too large -- check for a typo.'),
});
export type UpdateBudgetCategoryInput = z.infer<typeof updateBudgetCategorySchema>;

export const updateBudgetSettingsSchema = z.object({
  termLabel: z.string().trim().min(1, 'Enter a term label').max(100),
  termStartDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date'),
  termEndDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date'),
  // A larger ceiling than a single transaction -- this is a cumulative balance, which can
  // legitimately be bigger than any one payment -- but still finite, for the same reason every
  // other amount field here now has a cap.
  openingCashIdr: z.coerce.number().int().min(0, 'Enter 0 or more').max(1_000_000_000_000, 'That looks too large -- check for a typo.'),
  openingCashAsOf: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date'),
});
export type UpdateBudgetSettingsInput = z.infer<typeof updateBudgetSettingsSchema>;
export type AdminAttendanceCorrectionInput = z.infer<typeof adminAttendanceCorrectionSchema>;

const importBatchDateStr = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date');

export const importBatchRevenueRowSchema = z.object({
  entryDate: importBatchDateStr,
  amountIdr: budgetAmountIdr,
  payerSource: z.string().trim().min(1, 'Enter who this is from').max(300),
  description: optionalStr,
});
export const importBatchExpenseRowSchema = z.object({
  entryDate: importBatchDateStr,
  amountIdr: budgetAmountIdr,
  categoryId: z.coerce.number().int().positive('Choose a category'),
  vendorDescription: z.string().trim().min(1, 'Enter a vendor or description').max(300),
  authorizedBy: z.string().trim().min(1, 'Enter who authorized or made this purchase').max(200),
});

export const parseBankStatementSchema = z.object({
  fileUrl: z.string().trim().url('Enter a valid file URL'),
});
export type ParseBankStatementInput = z.infer<typeof parseBankStatementSchema>;

export const createBudgetImportBatchSchema = z.object({
  sourceLabel: z.string().trim().min(1, 'Enter a source label (e.g. the account/statement)').max(300),
  periodStart: importBatchDateStr.nullable().optional(),
  periodEnd: importBatchDateStr.nullable().optional(),
  openingBalanceIdr: z.coerce.number().int().nullable().optional(),
  closingBalanceIdr: z.coerce.number().int().nullable().optional(),
  revenue: z.array(importBatchRevenueRowSchema).max(500),
  expenses: z.array(importBatchExpenseRowSchema).max(500),
});
export type CreateBudgetImportBatchInput = z.infer<typeof createBudgetImportBatchSchema>;

// --- Budget Forecast ---

export const upsertBudgetForecastEntrySchema = z.object({
  quarterLabel: z.string().trim().min(1, 'Enter a quarter label').max(100),
  quarterStartDate: importBatchDateStr,
  quarterEndDate: importBatchDateStr,
  entryType: z.enum(['revenue', 'expense']),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  label: z.string().trim().min(1, 'Enter a label').max(300),
  estimatedAmountIdr: z.coerce.number().int('Whole rupiah only').positive('Enter an amount greater than 0'),
  notes: optionalStr,
});
export type UpsertBudgetForecastEntryInput = z.infer<typeof upsertBudgetForecastEntrySchema>;

export const createCurriculumTermSchema = z.object({
  className: z.string().trim().min(1, 'Class is required').max(100),
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  termLabel: z.string().trim().min(1, 'Term is required').max(200),
  frameworkLabel: z.string().trim().max(200).nullable().optional(),
});
export type CreateCurriculumTermInput = z.infer<typeof createCurriculumTermSchema>;

export const createCurriculumUnitSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300),
  description: z.string().trim().max(2000).nullable().optional(),
});
export type CreateCurriculumUnitInput = z.infer<typeof createCurriculumUnitSchema>;

export const updateCurriculumUnitSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
});
export type UpdateCurriculumUnitInput = z.infer<typeof updateCurriculumUnitSchema>;

export const LESSON_PHASES = ['content', 'review', 'revision', 'exam_skill', 'past_paper', 'buffer'] as const;

export const createCurriculumLessonSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300),
  objectives: z.string().trim().max(4000).nullable().optional(),
  phase: z.enum(LESSON_PHASES).optional(),
  syllabusRef: z.string().trim().max(200).nullable().optional(),
});
export type CreateCurriculumLessonInput = z.infer<typeof createCurriculumLessonSchema>;

export const updateCurriculumLessonSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300).optional(),
  objectives: z.string().trim().max(4000).nullable().optional(),
  worksheetUrl: z.string().trim().url().max(2000).nullable().optional(),
  worksheetTitle: z.string().trim().max(300).nullable().optional(),
  videoUrl: z.string().trim().url().max(2000).nullable().optional(),
  videoTitle: z.string().trim().max(300).nullable().optional(),
  equipmentNote: z.string().trim().max(1000).nullable().optional(),
  /** Only 'published' is ever accepted here -- a teacher confirming a generated lesson is the one
   * reviewStatus transition this route allows; there's no UI path back to 'needs_review' (see
   * publishLesson's own comment in curriculum.ts). */
  reviewStatus: z.literal('published').optional(),
  phase: z.enum(LESSON_PHASES).optional(),
  syllabusRef: z.string().trim().max(200).nullable().optional(),
  occurrenceId: z.coerce.number().int().positive().nullable().optional(),
  taught: z.boolean().optional(),
  flaggedForReteach: z.boolean().optional(),
});
export type UpdateCurriculumLessonInput = z.infer<typeof updateCurriculumLessonSchema>;

export const createSyllabusTopicSchema = z.object({
  ref: z.string().trim().min(1, 'Reference is required').max(50),
  parentRef: z.string().trim().max(50).nullable().optional(),
  title: z.string().trim().min(1, 'Title is required').max(300),
  sortOrder: z.coerce.number().int().optional(),
});
export type CreateSyllabusTopicInput = z.infer<typeof createSyllabusTopicSchema>;

export const updateSyllabusTopicSchema = z.object({
  known: z.boolean(),
});
export type UpdateSyllabusTopicInput = z.infer<typeof updateSyllabusTopicSchema>;

export const reorderSchema = z.object({ direction: z.enum(['up', 'down']) });
export type ReorderInput = z.infer<typeof reorderSchema>;

export const createCurriculumLessonResourceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300),
  url: z.string().trim().url().max(2000),
});
export type CreateCurriculumLessonResourceInput = z.infer<typeof createCurriculumLessonResourceSchema>;

export const setLessonProgressSchema = z.object({
  childId: z.coerce.number().int().positive(),
  lessonId: z.coerce.number().int().positive(),
  status: z.enum(['not_started', 'in_progress', 'completed']),
});
export type SetLessonProgressInput = z.infer<typeof setLessonProgressSchema>;

const multipleChoiceQuestionSchema = z
  .object({
    quizType: z.enum(['starter', 'exit', 'discussion']),
    questionType: z.literal('multiple_choice').default('multiple_choice'),
    question: z.string().trim().min(1, 'Question is required').max(500),
    options: z.array(z.string().trim().min(1).max(200)).min(2, 'At least two options are required').max(6),
    correctOptionIndex: z.coerce.number().int().min(0),
    hint: z.string().trim().max(300).nullable().optional(),
  })
  .refine((d) => d.correctOptionIndex < d.options.length, { message: 'correctOptionIndex must point at one of the options', path: ['correctOptionIndex'] });

/** A question the student answers by typing or recording their own words instead of picking an
 * option -- see curriculum_lesson_answer_submissions and OpenResponseStep.tsx. There's nothing to
 * auto-score, so no options/correctOptionIndex; a teacher grades it afterwards instead. */
const openResponseQuestionSchema = z.object({
  quizType: z.enum(['starter', 'exit', 'discussion']),
  questionType: z.literal('open_response'),
  question: z.string().trim().min(1, 'Question is required').max(500),
  hint: z.string().trim().max(300).nullable().optional(),
});

export const createQuizQuestionSchema = z.union([multipleChoiceQuestionSchema, openResponseQuestionSchema]);
export type CreateQuizQuestionInput = z.infer<typeof createQuizQuestionSchema>;

export const updateQuizQuestionSchema = z
  .object({
    question: z.string().trim().min(1, 'Question is required').max(500).optional(),
    options: z.array(z.string().trim().min(1).max(200)).min(2, 'At least two options are required').max(6).optional(),
    correctOptionIndex: z.coerce.number().int().min(0).optional(),
    hint: z.string().trim().max(300).nullable().optional(),
  })
  .refine((d) => d.correctOptionIndex === undefined || d.options === undefined || d.correctOptionIndex < d.options.length, {
    message: 'correctOptionIndex must point at one of the options',
    path: ['correctOptionIndex'],
  });
export type UpdateQuizQuestionInput = z.infer<typeof updateQuizQuestionSchema>;

/** A student's answer to an open_response question -- exactly one of answerText/answerAudioUrl,
 * matching curriculum_lesson_answer_submissions' own CHECK constraint. audioUrl is a Vercel Blob
 * URL from a prior upload (see /api/student/curriculum/answers/upload), never a raw file here. */
export const submitAnswerSchema = z
  .object({
    quizQuestionId: z.coerce.number().int().positive(),
    answerText: z.string().trim().max(4000).nullable().optional(),
    answerAudioUrl: z.string().trim().url().nullable().optional(),
  })
  .refine((d) => !!d.answerText || !!d.answerAudioUrl, { message: 'Type an answer or record one.' });
export type SubmitAnswerInput = z.infer<typeof submitAnswerSchema>;

export const gradeAnswerSchema = z.object({
  grade: z.string().trim().min(1).max(50).nullable(),
  comment: z.string().trim().max(2000).nullable().optional(),
});
export type GradeAnswerInput = z.infer<typeof gradeAnswerSchema>;

export const submitLessonWorksheetSchema = z
  .object({
    fileUrl: z.string().trim().url().nullable().optional(),
    answerAudioUrl: z.string().trim().url().nullable().optional(),
  })
  .refine((d) => !!d.fileUrl || !!d.answerAudioUrl, { message: 'Upload your worksheet or record a voice answer.' });
export type SubmitLessonWorksheetInput = z.infer<typeof submitLessonWorksheetSchema>;

export const gradeLessonWorksheetSchema = z.object({
  grade: z.string().trim().min(1).max(50).nullable(),
  comments: z.string().trim().max(2000).nullable().optional(),
});
export type GradeLessonWorksheetInput = z.infer<typeof gradeLessonWorksheetSchema>;

/** Discriminated on step -- matches the OnlineProgressStep union in lib/curriculum.ts. childId is
 * only present on the parent-portal route (the student route trusts the session's own childId
 * instead, same split as the existing progress-setting routes). */
export const onlineProgressStepSchema = z.discriminatedUnion('step', [
  z.object({ step: z.literal('intro'), childId: z.coerce.number().int().positive().optional() }),
  z.object({ step: z.literal('video'), childId: z.coerce.number().int().positive().optional() }),
  z.object({
    step: z.literal('starter_quiz'),
    childId: z.coerce.number().int().positive().optional(),
    score: z.coerce.number().int().min(0),
    total: z.coerce.number().int().min(1),
  }),
  z.object({ step: z.literal('discussion'), childId: z.coerce.number().int().positive().optional() }),
  z.object({
    step: z.literal('exit_quiz'),
    childId: z.coerce.number().int().positive().optional(),
    score: z.coerce.number().int().min(0),
    total: z.coerce.number().int().min(1),
  }),
  z.object({ step: z.literal('interactive_complete'), childId: z.coerce.number().int().positive().optional() }),
]);
export type OnlineProgressStepInput = z.infer<typeof onlineProgressStepSchema>;

// Exam board/series and a syllabus PDF are required for every exam-track class, but a
// Kindergarten job has none of the three -- there's no exam for a 2-5 year old to sit (see
// job-runner.ts's isKindergartenYearLevel branch, which plans topics from framework knowledge
// instead of a parsed syllabus). Conditional on className via .superRefine rather than two
// separate schemas, since every other field is identical either way.
export const createGenerationJobSchema = z
  .object({
    className: z.string().trim().min(1, 'Class is required').max(100),
    subject: z.string().trim().min(1, 'Subject is required').max(200),
    termLabel: z.string().trim().min(1, 'Term is required').max(200),
    examBoard: z.string().trim().max(200).nullable().optional(),
    examSeries: z.string().trim().max(100).nullable().optional(),
    frameworkLabel: z.string().trim().max(200).nullable().optional(),
    syllabusPdfUrl: z.string().trim().url().max(2000).nullable().optional(),
    workbookPdfUrl: z.string().trim().url().max(2000).nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if (isKindergartenYearLevel(v.className)) return;
    if (!v.examBoard?.trim()) ctx.addIssue({ code: 'custom', message: 'Exam board / code is required', path: ['examBoard'] });
    if (!v.examSeries?.trim()) ctx.addIssue({ code: 'custom', message: 'Exam series is required', path: ['examSeries'] });
    if (!v.syllabusPdfUrl?.trim()) ctx.addIssue({ code: 'custom', message: 'A syllabus PDF is required', path: ['syllabusPdfUrl'] });
  });
export type CreateGenerationJobInput = z.infer<typeof createGenerationJobSchema>;

// --- Static course import (no LLM call) -----------------------------------------------------
// Validates a fully pre-authored course JSON against the exact same shape
// AnthropicContentGenerationProvider produces internally (see src/lib/curriculum-generation/
// types.ts) -- CurriculumTermContentModule's own {input, content} shape, the one
// StaticContentGenerationProvider already consumes for the hand-coded content modules under
// src/lib/curriculum-generation/content/. Importing a file matching this schema runs through
// generateCurriculumTerm() exactly as a live AnthropicContentGenerationProvider run would
// (pacing, DB insertion, needs_review gating, docx/PDF worksheet generation) -- it just never
// calls an LLM, since every field below is already fully written out.

const worksheetQuestionSchema = z.object({
  prompt: z.string().trim().min(1, 'prompt is required'),
  marks: z.number().int().positive().optional(),
  answer: z.string().trim().min(1).optional(),
});
const worksheetContentSchema = z.object({
  title: z.string().trim().min(1, 'title is required'),
  instructions: z.string().trim().optional(),
  questions: z.array(worksheetQuestionSchema).min(1, 'questions must have at least one entry'),
});

const baseStepFields = {
  id: z.string().trim().min(1, 'id is required'),
  kicker: z.string().trim().optional(),
  title: z.string().trim().optional(),
  lede: z.string().trim().optional(),
};

const explanationStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('explanation'),
  conceptId: z.string().trim().optional(),
  definition: z.string().trim().min(1, 'definition is required'),
  example: z.string().trim().min(1, 'example is required'),
});
const flipCardStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('flip_card'),
  cards: z
    .array(z.object({ term: z.string().trim().min(1), hint: z.string().trim().optional(), definition: z.string().trim().min(1) }))
    .min(1, 'cards must have at least one entry'),
  testsConceptIds: z.array(z.string()).optional(),
});
const guessRevealStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('guess_reveal'),
  cards: z
    .array(
      z.object({
        question: z.string().trim().min(1),
        answer: z.string().trim().min(1),
        tags: z.array(z.object({ label: z.string().trim().min(1), tone: z.enum(['up', 'down', 'neutral']) })).optional(),
      })
    )
    .min(1, 'cards must have at least one entry'),
  testsConceptIds: z.array(z.string()).optional(),
});
const sortClassifyStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('sort_classify'),
  categories: z.array(z.string().trim().min(1)).min(2, 'categories needs at least two entries'),
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        label: z.string().trim().min(1),
        correctCategory: z.string().trim().min(1),
        reason: z.string().trim().min(1),
      })
    )
    .min(1, 'items must have at least one entry'),
  testsConceptIds: z.array(z.string()).optional(),
});
const tapRevealGridStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('tap_reveal_grid'),
  cards: z
    .array(z.object({ id: z.string().trim().min(1), icon: z.string().trim().optional(), label: z.string().trim().min(1), content: z.string().trim().min(1) }))
    .min(1, 'cards must have at least one entry'),
});
const workedExampleStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('worked_example'),
  steps: z.array(z.object({ label: z.string().trim().min(1), detail: z.string().trim().min(1) })).min(1, 'steps must have at least one entry'),
  testsConceptIds: z.array(z.string()).optional(),
});
const interactiveCalculatorStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('interactive_calculator'),
  scenarios: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        label: z.string().trim().min(1),
        readouts: z.array(z.object({ label: z.string().trim().min(1), value: z.string().trim().min(1) })).min(1),
      })
    )
    .min(1, 'scenarios must have at least one entry'),
});
const dataTableStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('data_table'),
  columns: z.array(z.string()).min(1, 'columns must have at least one entry'),
  rows: z.array(z.array(z.union([z.string(), z.number()]))),
  highlightRowIndex: z.number().int().nonnegative().optional(),
});
const proportionalBarCompareStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('proportional_bar_compare'),
  unit: z.string().trim().optional(),
  items: z
    .array(z.object({ label: z.string().trim().min(1), value: z.number(), tone: z.enum(['teal', 'orange', 'lightteal']).optional() }))
    .min(1, 'items must have at least one entry'),
});
const quizRefStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('quiz'),
  quizType: z.enum(['starter', 'exit']),
});
const inlineQuizStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('inline_quiz'),
  questions: z
    .array(
      z.object({
        question: z.string().trim().min(1),
        options: z.array(z.string().trim().min(1)).min(2, 'options needs at least two entries'),
        correctOptionIndex: z.number().int().nonnegative(),
        feedback: z.string().trim().min(1),
      })
    )
    .min(1, 'questions must have at least one entry'),
  testsConceptIds: z.array(z.string()).optional(),
});
const recapChecklistStepSchema = z.object({
  ...baseStepFields,
  type: z.literal('recap_checklist'),
  summaryPoints: z.array(z.string().trim().min(1)).min(1, 'summaryPoints must have at least one entry'),
  homeworkItems: z.array(z.string().trim().min(1)),
});

const interactiveStepSchema = z.discriminatedUnion('type', [
  explanationStepSchema,
  flipCardStepSchema,
  guessRevealStepSchema,
  sortClassifyStepSchema,
  tapRevealGridStepSchema,
  workedExampleStepSchema,
  interactiveCalculatorStepSchema,
  dataTableStepSchema,
  proportionalBarCompareStepSchema,
  quizRefStepSchema,
  inlineQuizStepSchema,
  recapChecklistStepSchema,
]);

const teachingScriptSchema = z.object({
  overview: z.string().trim().min(1, 'overview is required'),
  steps: z.array(
    z.object({
      stepId: z.string().trim().min(1, 'stepId is required'),
      talkingPoints: z.array(z.string().trim().min(1)).min(1, 'talkingPoints must have at least one entry'),
      timingMinutes: z.number().positive().optional(),
      misconceptions: z.array(z.string()).optional(),
    })
  ),
});

const generatedQuizQuestionSchema = z.object({
  quizType: z.enum(['starter', 'exit']),
  question: z.string().trim().min(1, 'question is required'),
  options: z.array(z.string().trim().min(1)).min(2, 'options needs at least two entries').max(6),
  correctOptionIndex: z.number().int().nonnegative(),
  hint: z.string().trim().optional(),
});
const generatedFlashcardSchema = z.object({
  term: z.string().trim().min(1, 'term is required'),
  definition: z.string().trim().min(1, 'definition is required'),
});
const calculationCheckSchema = z.object({
  description: z.string().trim().min(1, 'description is required'),
  expression: z.string().trim().min(1, 'expression is required'),
  expectedResult: z.number(),
});

const generatedLessonSchema = z.object({
  title: z.string().trim().min(1, 'title is required'),
  objectives: z.string().trim().min(1, 'objectives is required'),
  interactiveContent: z.object({ steps: z.array(interactiveStepSchema).min(1, 'interactiveContent.steps must have at least one entry') }),
  teachingScript: teachingScriptSchema,
  quizQuestions: z.array(generatedQuizQuestionSchema),
  flashcards: z.array(generatedFlashcardSchema),
  calculationChecks: z.array(calculationCheckSchema).optional(),
  phase: z.enum(LESSON_PHASES).optional(),
  syllabusRef: z.string().trim().optional(),
  worksheetContent: worksheetContentSchema.optional(),
});

interface SyllabusTopicNodeInput {
  id: string;
  title: string;
  description?: string;
  assessmentObjectives?: string[];
  subtopics?: SyllabusTopicNodeInput[];
}
/** Recursive -- see SyllabusTopicNode in curriculum-generation/types.ts. z.lazy is zod 3's
 * standard pattern for a self-referencing schema; the explicit z.ZodType<...> annotation is
 * required alongside it since TypeScript can't infer a recursive type from z.lazy's callback
 * alone. */
const syllabusTopicNodeSchema: z.ZodType<SyllabusTopicNodeInput> = z.lazy(() =>
  z.object({
    id: z.string().trim().min(1, 'id is required'),
    title: z.string().trim().min(1, 'title is required'),
    description: z.string().trim().optional(),
    assessmentObjectives: z.array(z.string()).optional(),
    subtopics: z.array(syllabusTopicNodeSchema).optional(),
  })
);

const parsedSyllabusSchema = z.object({
  subject: z.string().trim().min(1, 'subject is required'),
  frameworkLabel: z.string().trim().optional(),
  topicTree: z.array(syllabusTopicNodeSchema).min(1, 'topicTree must have at least one top-level topic'),
  assessmentObjectives: z.array(z.string()),
  components: z.array(
    z.object({
      name: z.string().trim().min(1, 'name is required'),
      description: z.string().trim().optional(),
      weightingPercent: z.number().optional(),
    })
  ),
});

const generatedUnitSchema = z.object({
  topicId: z.string().trim().min(1, 'topicId is required'),
  title: z.string().trim().min(1, 'title is required'),
  description: z.string().trim().optional(),
  lessons: z.array(generatedLessonSchema).min(1, 'lessons must have at least one entry'),
});

const workbookMasterySignalSchema = z.object({
  topicId: z.string().trim().min(1),
  topicTitle: z.string().trim().min(1),
  evidence: z.string().trim().min(1),
  confidence: z.enum(['low', 'medium', 'high']),
});

export const curriculumImportSchema = z
  .object({
    // Explicit provenance flag for the topic/strand structure below -- false means it was
    // reconstructed (e.g. from web search) rather than read from the real official syllabus
    // document. Optional and defaults to unspecified (curriculum_terms.source_verified stays
    // NULL) so existing/hand-authored import files aren't required to carry it; when present,
    // sourceNote should explain the provenance in plain language for a teacher reviewing the
    // course (see the unverified-source banner in CurriculumPlanManager).
    sourceVerified: z.boolean().optional(),
    sourceNote: z.string().trim().max(2000).optional(),
    input: z.object({
      className: z.string().trim().min(1, 'input.className is required').max(100),
      subject: z.string().trim().min(1, 'input.subject is required').max(200),
      termLabel: z.string().trim().min(1, 'input.termLabel is required').max(200),
      frameworkLabel: z.string().trim().max(200).nullable().optional(),
    }),
    content: z.object({
      parsedSyllabus: parsedSyllabusSchema,
      units: z.record(z.string(), generatedUnitSchema),
      workbookAnalysis: z.object({ masterySignals: z.array(workbookMasterySignalSchema) }).optional(),
    }),
  })
  // Cross-checks content.units against parsedSyllabus.topicTree -- StaticContentGenerationProvider
  // looks up content.units[topic.id] for every *top-level* topic (see its own comment in
  // static-provider.ts); catching a missing/mismatched entry here gives a clear, actionable error
  // instead of a runtime throw partway through generateCurriculumTerm().
  .superRefine((val, ctx) => {
    for (const topic of val.content.parsedSyllabus.topicTree) {
      const unit = val.content.units[topic.id];
      if (!unit) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `content.units is missing an entry for top-level topic id "${topic.id}" (every parsedSyllabus.topicTree entry needs a matching unit in content.units, keyed by its id).`,
          path: ['content', 'units', topic.id],
        });
      } else if (unit.topicId !== topic.id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `content.units["${topic.id}"].topicId is "${unit.topicId}" but must match the map key "${topic.id}".`,
          path: ['content', 'units', topic.id, 'topicId'],
        });
      }
    }
  });
export type CurriculumImportInput = z.infer<typeof curriculumImportSchema>;

export const importCourseRequestSchema = z.object({
  course: curriculumImportSchema,
  allowUpdatingExistingTerm: z.boolean().optional(),
});
export type ImportCourseRequestInput = z.infer<typeof importCourseRequestSchema>;

// ---------------------------------------------------------------------------
// Class-curriculum import format -- a compact, human-authorable per-class/subject
// input (see DASHBOARDSPEC.md's data/<class>.json) that a school can write directly
// against real Cambridge syllabus refs, without hand-writing every lesson's full
// interactive_content/teaching_script/worksheetContent the way curriculumImportSchema
// requires. src/lib/curriculum-generation/class-curriculum/ turns one of these into the
// same fully-authored shape (scheduling, lesson-plan derivation, worksheet derivation),
// which then runs through the same generateCurriculumTerm() pipeline every other import
// path uses. Field names and shape intentionally match the spec document exactly.
const WEEKDAY_ABBR = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type WeekdayAbbr = (typeof WEEKDAY_ABBR)[number];

export const classCurriculumLessonPhase = ['content', 'practice', 'review', 'assessment', 'project'] as const;
export type ClassCurriculumLessonPhase = (typeof classCurriculumLessonPhase)[number];

const classCurriculumResourceSchema = z.object({
  title: z.string().trim().min(1),
  url: z.string().trim().min(1),
});

const classCurriculumObjectiveSchema = z.object({
  ref: z.string().trim().min(1, 'ref is required'),
  title: z.string().trim().min(1, 'title is required'),
});

const classCurriculumStrandDefSchema = z.object({
  title: z.string().trim().min(1),
  objectives: z.array(classCurriculumObjectiveSchema).min(1, 'a curriculum strand needs at least one objective'),
});

const classCurriculumMapSchema = z.object({
  code: z.string().trim(),
  title: z.string().trim().min(1),
  stage: z.string().trim().min(1),
  framework: z.string().trim().min(1),
  note: z.string().trim().optional(),
  strands: z.array(classCurriculumStrandDefSchema).min(1, 'curriculum.strands must have at least one entry'),
});

const classCurriculumOngoingSchema = z.object({
  title: z.string().trim().min(1),
  blurb: z.string().trim().optional(),
  items: z.array(classCurriculumObjectiveSchema),
});

const classCurriculumSequenceItemSchema = z.object({
  title: z.string().trim().min(1),
  phase: z.enum(classCurriculumLessonPhase).optional(),
  refs: z.array(z.string().trim().min(1)).optional(),
  codes: z.array(z.string().trim().min(1)).optional(),
  notes: z.string().trim().optional(),
});

const classCurriculumStrandSchema = z.object({
  title: z.string().trim().min(1),
  days: z.array(z.enum(WEEKDAY_ABBR)).min(1, 'a strand needs at least one teaching day'),
  /** Omitted for a normal unit-based strand. 'sequence' takes `sequence` below instead of
   * pulling from top-level units -- for a weekly-repeating strand like phonics that isn't
   * organised into discrete units at all. */
  kind: z.literal('sequence').optional(),
  sequence: z.array(classCurriculumSequenceItemSchema).optional(),
  refs: z.array(z.string().trim().min(1)).optional(),
});

const classCurriculumLessonSchema = z.object({
  title: z.string().trim().min(1, 'lesson title is required'),
  refs: z.array(z.string().trim().min(1)).optional(),
  codes: z.array(z.string().trim().min(1)).optional(),
  phase: z.enum(classCurriculumLessonPhase).optional(),
  notes: z.string().trim().optional(),
});

const classCurriculumUnitSchema = z.object({
  title: z.string().trim().min(1, 'unit title is required'),
  short: z.string().trim().min(1, 'unit short name is required'),
  strand: z.string().trim().min(1, 'unit.strand is required'),
  weight: z.number().positive('unit.weight must be a positive number'),
  refs: z.array(z.string().trim().min(1)).optional(),
  /** Required only when the file's allocation is 'by-term' -- see the top-level superRefine. */
  term: z.string().trim().min(1).optional(),
  vocabulary: z.string().trim().optional(),
  materials: z.string().trim().optional(),
  practice: z.array(z.string().trim().min(1)).optional(),
  lessons: z.array(classCurriculumLessonSchema).min(1, 'a unit needs at least one authored lesson'),
});

export const classCurriculumImportSchema = z
  .object({
    title: z.string().trim().min(1, 'title is required'),
    /** May be "" when the syllabus code is unknown. */
    code: z.string().trim(),
    short: z.string().trim().min(1, 'short is required'),
    periods_text: z.string().trim().min(1, 'periods_text is required'),
    allocation: z.enum(['continuous', 'by-term']),
    drive_folder: z.string().trim().optional(),
    resources: z.array(classCurriculumResourceSchema).optional(),
    curriculum: classCurriculumMapSchema,
    ongoing: classCurriculumOngoingSchema.optional(),
    strands: z.array(classCurriculumStrandSchema).min(1, 'strands must have at least one entry'),
    units: z.array(classCurriculumUnitSchema),
  })
  .superRefine((val, ctx) => {
    const allRefs = new Set(val.curriculum.strands.flatMap((s) => s.objectives.map((o) => o.ref)));
    const strandTitles = new Set(val.strands.map((s) => s.title));

    for (const [i, unit] of val.units.entries()) {
      if (!strandTitles.has(unit.strand)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `units[${i}].strand "${unit.strand}" does not match any strands[].title.`,
          path: ['units', i, 'strand'],
        });
      }
      if (val.allocation === 'by-term' && !unit.term) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `units[${i}] ("${unit.title}") is missing "term" -- required when allocation is "by-term".`,
          path: ['units', i, 'term'],
        });
      }
      for (const ref of unit.refs ?? []) {
        if (!allRefs.has(ref)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `units[${i}].refs references "${ref}", which is not in curriculum.strands[].objectives[].ref.`,
            path: ['units', i, 'refs'],
          });
        }
      }
      for (const [j, lesson] of unit.lessons.entries()) {
        for (const ref of lesson.refs ?? []) {
          if (!allRefs.has(ref)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `units[${i}].lessons[${j}] ("${lesson.title}") references ref "${ref}", which is not in curriculum.strands[].objectives[].ref.`,
              path: ['units', i, 'lessons', j, 'refs'],
            });
          }
        }
      }
    }

    for (const [i, strand] of val.strands.entries()) {
      if (strand.kind === 'sequence') {
        if (!strand.sequence || strand.sequence.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `strands[${i}] ("${strand.title}") has kind "sequence" but no sequence items.`,
            path: ['strands', i, 'sequence'],
          });
        }
      } else if (!val.units.some((u) => u.strand === strand.title)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `strands[${i}] ("${strand.title}") has no matching units[].strand entry and is not kind "sequence" -- it would never be scheduled.`,
          path: ['strands', i],
        });
      }
    }
  });
export type ClassCurriculumImportInput = z.infer<typeof classCurriculumImportSchema>;

// --- Real, pre-authored teaching export (export/<group>/<class>.json -- see
// class-curriculum/real-teaching-import.ts). Unlike classCurriculumImportSchema above (a compact
// spec this app schedules and derives plans/worksheets from), every lesson here already carries
// its own real date, full plan and worksheet -- this schema just validates the shape is what the
// importer expects, with no scheduling logic of its own. ---

const realTeachingObjectiveSchema = z.object({
  ref: z.string().trim().min(1),
  title: z.string().trim().min(1),
});

const realTeachingResourceSchema = z.object({
  title: z.string().trim().min(1),
  url: z.string().trim().min(1),
});

const realTeachingCurriculumSchema = z.object({
  code: z.string().trim(),
  title: z.string().trim().min(1),
  stage: z.string().trim(),
  framework: z.string().trim().optional(),
  note: z.string().trim().min(1, 'curriculum.note is required -- it is the honest provenance line and must be rendered, never dropped'),
  strands: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        objectives: z.array(realTeachingObjectiveSchema),
      })
    )
    .min(1),
});

const realTeachingOngoingSchema = z.object({
  title: z.string().trim().min(1),
  blurb: z.string().trim().min(1),
  items: z.array(realTeachingObjectiveSchema),
});

const realTeachingUnitSchema = z.object({
  title: z.string().trim().min(1),
  short: z.string().trim().optional(),
  strand: z.string().trim().min(1),
  refs: z.array(z.string().trim()).optional(),
  vocabulary: z.string().trim().optional(),
  materials: z.string().trim().optional(),
});

const realTeachingPlanSchema = z.object({
  objectives: z.array(realTeachingObjectiveSchema).optional().default([]),
  focus: z.string().trim().optional().default(''),
  prior: z.string().trim().optional().default(''),
  next: z.string().trim().optional().default(''),
  intro: z.string().trim().optional().default(''),
  main: z.array(z.string()).optional().default([]),
  plenary: z.string().trim().optional().default(''),
  look_for: z.string().trim().optional().default(''),
  resources: z.array(z.string()).optional().default([]),
  vocabulary: z.string().trim().optional().default(''),
  notes: z.string().trim().optional().default(''),
  timings: z.array(z.string()).optional().default([]),
});

const realTeachingWorksheetSchema = z.object({
  tasks: z.array(
    z.object({
      heading: z.string().trim().min(1),
      instruction: z.string().trim().optional().default(''),
      /** Trusted HTML fragment from the source's own export -- see the column comment on
       * curriculum_unit_lessons.real_worksheet in db.ts for the "no scripts, no external
       * references" guarantee this relies on. */
      body: z.string(),
    })
  ),
  objectives: z.string().trim().optional().default(''),
});

const realTeachingLessonSchema = z.object({
  lesson: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  weekday: z.string().trim(),
  term: z.string().trim().min(1),
  unit: z.string().trim().min(1),
  strand: z.string().trim().min(1),
  phase: z.enum(['content', 'practice', 'review', 'assessment', 'project']),
  refs: z.array(z.string().trim()).optional().default([]),
  title: z.string().trim().min(1),
  notes: z.string().trim().optional().default(''),
  plan: realTeachingPlanSchema,
  worksheet: realTeachingWorksheetSchema,
});

export const realTeachingExportSchema = z.object({
  group: z.string().trim().min(1),
  groupLabel: z.string().trim().min(1),
  stage: z.string().trim(),
  slug: z.string().trim().min(1),
  title: z.string().trim().min(1),
  short: z.string().trim().min(1),
  code: z.string().trim(),
  periods: z.string().trim(),
  driveFolder: z.string().trim().optional(),
  resources: z.array(realTeachingResourceSchema).optional().default([]),
  curriculum: realTeachingCurriculumSchema,
  ongoing: realTeachingOngoingSchema.nullish(),
  units: z.array(realTeachingUnitSchema).optional().default([]),
  lessons: z.array(realTeachingLessonSchema).min(1, 'a class export needs at least one lesson'),
});
export type RealTeachingExportInput = z.infer<typeof realTeachingExportSchema>;

export const createResourceRequestSchema = z.object({
  itemDescription: z.string().trim().min(1, 'Describe the item or resource').max(500),
  reason: z.string().trim().max(2000).nullable().optional(),
  amountIdr: budgetAmountIdr.nullable().optional(),
  receiptUrl: z.string().trim().url().nullable().optional(),
});
export type CreateResourceRequestInput = z.infer<typeof createResourceRequestSchema>;

/** Attaching/updating a receipt is the requester's own action (they're the one with the paper
 * trail), separate from the admin's approve/reject decision below -- see the route's field-based
 * role split. */
export const attachResourceRequestReceiptSchema = z.object({
  receiptUrl: z.string().trim().url(),
  amountIdr: budgetAmountIdr.nullable().optional(),
});
export type AttachResourceRequestReceiptInput = z.infer<typeof attachResourceRequestReceiptSchema>;

export const decideResourceRequestSchema = z.object({
  status: z.enum(['approved', 'rejected']).optional(),
  adminNotes: z.string().trim().max(2000).nullable().optional(),
});
export type DecideResourceRequestInput = z.infer<typeof decideResourceRequestSchema>;

const contractOptionalText = z.string().trim().max(4000).optional().or(z.literal(''));
const contractDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be a valid date');

export const generateStaffContractSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  positionTitle: z.string().trim().min(1, 'Position is required').max(200),
  roleSummary: contractOptionalText,
  targetGroup: contractOptionalText,
  workDays: contractOptionalText,
  workingHoursPerDay: contractOptionalText,
  salaryIdr: z.coerce.number().nonnegative('Must be zero or more').max(1_000_000_000),
  termEndDate: contractDate,
  ktpNumber: contractOptionalText,
  employeeAddress: contractOptionalText,
  signedPlace: contractOptionalText,
  additionalTerms: contractOptionalText,
  send: z.boolean().default(false),
});
export type GenerateStaffContractInput = z.infer<typeof generateStaffContractSchema>;

export const uploadStaffContractSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  fileUrl: z.string().trim().url(),
});
export type UploadStaffContractInput = z.infer<typeof uploadStaffContractSchema>;

export const signStaffContractSchema = z.object({
  signedByName: z.string().trim().min(1, 'Signed-by name is required').max(200),
  signatureDataUrl: z
    .string()
    .trim()
    .regex(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/, 'Invalid signature image'),
});
export type SignStaffContractInput = z.infer<typeof signStaffContractSchema>;

export const verifyStaffContractPinSchema = z.object({
  pin: z.string().trim().min(1, 'Enter the access code'),
});
export type VerifyStaffContractPinInput = z.infer<typeof verifyStaffContractPinSchema>;

export const createCommunityPostSchema = z.object({
  title: z.string().trim().max(200).optional().or(z.literal('')),
  body: z.string().trim().min(1, 'Write something before posting').max(5000),
  photoUrls: z.array(z.string().trim().url()).max(20).default([]),
  attachmentUrl: z.string().trim().url().optional().or(z.literal('')),
  attachmentName: z.string().trim().max(200).optional().or(z.literal('')),
});
export type CreateCommunityPostInput = z.infer<typeof createCommunityPostSchema>;

export const updateAdultsInHouseholdSchema = z.object({
  adultsInHousehold: z.coerce.number().int().min(1, 'Must be at least 1').max(10, 'That looks too high -- contact the office if it is correct'),
});
export type UpdateAdultsInHouseholdInput = z.infer<typeof updateAdultsInHouseholdSchema>;

const discountOptionalText = z.string().trim().max(500).optional().or(z.literal(''));

export const upsertPartnerDiscountSchema = z.object({
  businessName: z.string().trim().min(1, 'Business name is required').max(200),
  category: z.enum(['restaurant', 'activity', 'other']).default('other'),
  discountDescription: z.string().trim().min(1, 'Describe the discount').max(500),
  address: discountOptionalText,
  phone: discountOptionalText,
  website: z.string().trim().max(300).optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});
export type UpsertPartnerDiscountInput = z.infer<typeof upsertPartnerDiscountSchema>;

const guideOptionalText = z.string().trim().max(500).optional().or(z.literal(''));
export const LOMBOK_GUIDE_CATEGORIES = ['car_rental', 'attraction', 'activity', 'food_shopping', 'medical', 'real_estate', 'other'] as const;

export const upsertLombokGuideEntrySchema = z.object({
  category: z.enum(LOMBOK_GUIDE_CATEGORIES).default('other'),
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().min(1, 'Description is required').max(1000),
  address: guideOptionalText,
  phone: guideOptionalText,
  website: z.string().trim().max(300).optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});
export type UpsertLombokGuideEntryInput = z.infer<typeof upsertLombokGuideEntrySchema>;

export const sendLombokGuideSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  childFullName: z.string().trim().max(200).optional().or(z.literal('')),
});
export type SendLombokGuideInput = z.infer<typeof sendLombokGuideSchema>;

// --- Serangan English School dashboard ---

export const seranganLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
export type SeranganLoginInput = z.infer<typeof seranganLoginSchema>;

export const seranganForgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});
export type SeranganForgotPasswordInput = z.infer<typeof seranganForgotPasswordSchema>;

export const seranganResetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Missing reset token'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});
export type SeranganResetPasswordInput = z.infer<typeof seranganResetPasswordSchema>;

const seranganDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be a valid date');
const seranganOptionalText = z.string().trim().max(2000).optional().or(z.literal(''));
const seranganOptionalCount = z.coerce.number().int().min(0).max(10_000).nullable().optional();
const seranganAmountIdr = z.coerce.number().nonnegative('Must be zero or more').max(100_000_000_000);

export const upsertSeranganEntrySchema = z.object({
  entryDate: seranganDate,
  activity: z.string().trim().min(1, 'Activity is required').max(300),
  staffPresent: seranganOptionalText,
  visitorsPresent: seranganOptionalText,
  childrenCount: seranganOptionalCount,
  boysEstimate: seranganOptionalCount,
  girlsEstimate: seranganOptionalCount,
  ageEstimateNote: seranganOptionalText,
  notes: seranganOptionalText,
  photoUrls: z.array(z.string().trim().url()).max(20).optional().default([]),
});
export type UpsertSeranganEntryInput = z.infer<typeof upsertSeranganEntrySchema>;

export const upsertSeranganBudgetSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  budgetAmountIdr: seranganAmountIdr,
  notes: seranganOptionalText,
});
export type UpsertSeranganBudgetInput = z.infer<typeof upsertSeranganBudgetSchema>;

export const upsertSeranganDonationSchema = z.object({
  donationDate: seranganDate,
  donorName: seranganOptionalText,
  amountIdr: seranganAmountIdr,
  notes: seranganOptionalText,
});
export type UpsertSeranganDonationInput = z.infer<typeof upsertSeranganDonationSchema>;

export const upsertSeranganExpenditureSchema = z.object({
  expenseDate: seranganDate,
  category: seranganOptionalText,
  description: z.string().trim().min(1, 'Description is required').max(500),
  amountIdr: seranganAmountIdr,
});
export type UpsertSeranganExpenditureInput = z.infer<typeof upsertSeranganExpenditureSchema>;

export const upsertSeranganCampaignSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: seranganOptionalText,
  status: z.enum(['planned', 'active', 'completed']).default('planned'),
  startDate: seranganDate.optional().or(z.literal('')),
  endDate: seranganDate.optional().or(z.literal('')),
  notes: seranganOptionalText,
});
export type UpsertSeranganCampaignInput = z.infer<typeof upsertSeranganCampaignSchema>;

export const seranganParseBankStatementSchema = z.object({
  fileUrl: z.string().trim().url('Enter a valid file URL'),
});
export type SeranganParseBankStatementInput = z.infer<typeof seranganParseBankStatementSchema>;

/** The reviewed, human-confirmed rows from a parsed bank/Wise statement (see
 * SeranganStatementImportReview.tsx) -- reuses the same per-row shapes as the manual
 * donation/expenditure forms, since by the time this is submitted each row is just an ordinary
 * donation or expenditure that happened to start life as a transcribed statement line. */
export const importSeranganStatementSchema = z.object({
  donations: z.array(upsertSeranganDonationSchema).max(500),
  expenditures: z.array(upsertSeranganExpenditureSchema).max(500),
});
export type ImportSeranganStatementInput = z.infer<typeof importSeranganStatementSchema>;

export const upsertSeranganObjectiveSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: seranganOptionalText,
});
export type UpsertSeranganObjectiveInput = z.infer<typeof upsertSeranganObjectiveSchema>;

export const upsertSeranganGoalSchema = z.object({
  objectiveId: z.coerce.number().int().positive(),
  title: z.string().trim().min(1, 'Title is required').max(300),
  status: z.enum(['not_started', 'in_progress', 'achieved']).default('not_started'),
  targetDate: seranganDate.optional().or(z.literal('')),
  notes: seranganOptionalText,
});
export type UpsertSeranganGoalInput = z.infer<typeof upsertSeranganGoalSchema>;

export const createSeranganUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  displayName: seranganOptionalText,
  role: z.enum(['admin', 'staff']).default('staff'),
});
export type CreateSeranganUserInput = z.infer<typeof createSeranganUserSchema>;

export const updateSeranganUserSchema = z.object({
  isActive: z.boolean(),
});
export type UpdateSeranganUserInput = z.infer<typeof updateSeranganUserSchema>;
