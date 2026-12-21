import { Document, Page, View, Text, Image, StyleSheet } from '@react-pdf/renderer';
import { registerBrandFonts, BRAND_COLORS } from './fonts';
import { LOGO_PNG_BUFFER } from './assets';
import {
  ACHIEVEMENT_SCALE,
  EFFORT_SCALE,
  SOCIAL_RATING_LABELS,
  SOCIAL_CRITERIA,
  type Achievement,
  type Effort,
  type SocialRating,
  type SocialCriterionKey,
} from '@/lib/family-data';

registerBrandFonts();

export interface LearningProfileSubjectData {
  subject_area: string;
  sub_subject: string | null;
  achievement: Achievement | null;
  effort: Effort | null;
  teacher_comment: string | null;
  teacher_name: string | null;
}

export interface LearningProfileData {
  term_label: string;
  grade_label: string | null;
  homeroom_teacher_name: string | null;
  general_comment: string | null;
  whole_days_absent: string | null;
  partial_days_absent: string | null;
  extra_activities: string | null;
  positive_attitude: SocialRating | null;
  respects_rights_of_others: SocialRating | null;
  respects_class_school_rules: SocialRating | null;
  works_well_independently: SocialRating | null;
  shows_initiative_enthusiasm: SocialRating | null;
  helps_encourages_others: SocialRating | null;
  principal_name: string | null;
  principal_signature_data_url: string | null;
}

// The header and footer are both absolutely positioned bands, repeated on every page via
// `fixed`, so they never participate in the normal content flow/pagination math -- the Page's
// own paddingTop/paddingBottom below reserve real space matching their rendered heights (plus a
// deliberate few extra points of breathing room) instead, so flowing body content can never start
// underneath the header, run into the footer, or crowd right up against either one, on page 1 or
// on any page a long report auto-wraps onto (verified by rendering multi-page test reports --
// a long general comment, and every subject given a long teacher comment -- and checking every
// page's actual text positions land clear of both bands).
const HEADER_HEIGHT = 119 + 10; // paddingVertical 24*2 + the 71pt-tall logo, its tallest child, +10pt clearance
const FOOTER_HEIGHT = 40 + 14; // padding 10*2 + one line of 8pt text, +14pt clearance

const styles = StyleSheet.create({
  page: { paddingTop: HEADER_HEIGHT, paddingBottom: FOOTER_HEIGHT, fontFamily: 'Nunito Sans', fontSize: 10, color: BRAND_COLORS.ink },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: BRAND_COLORS.tealDeep,
    paddingVertical: 24,
    paddingHorizontal: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: { width: 90, height: 71 },
  headerRight: { alignItems: 'flex-end' },
  scriptTitle: { fontFamily: 'Shadows Into Light', fontSize: 26, color: '#aafdfa' },
  subTitle: { fontFamily: 'Telex', fontSize: 11, color: '#ffffff', marginTop: 2 },
  body: { paddingHorizontal: 36, paddingVertical: 12 },
  infoBox: {
    borderWidth: 1,
    borderColor: BRAND_COLORS.sand,
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
  },
  infoLabel: { fontSize: 8, fontWeight: 700, color: BRAND_COLORS.inkSoft, textTransform: 'uppercase' },
  infoValue: { fontSize: 12, marginTop: 2 },
  sectionTitle: { fontFamily: 'Telex', fontSize: 13, color: BRAND_COLORS.tealDeep, marginBottom: 6, marginTop: 14 },
  commentBox: {
    borderWidth: 1,
    borderColor: BRAND_COLORS.orange,
    backgroundColor: '#fff8ef',
    borderRadius: 6,
    padding: 10,
    lineHeight: 1.5,
  },
  row: { flexDirection: 'row' },
  tableHeader: { backgroundColor: BRAND_COLORS.teal, color: '#ffffff', fontWeight: 700, padding: 6, fontSize: 9 },
  tableCell: { padding: 6, fontSize: 9, borderBottomWidth: 1, borderBottomColor: BRAND_COLORS.sand },
  subjectHeader: {
    backgroundColor: BRAND_COLORS.orange,
    color: '#46280a',
    fontWeight: 700,
    padding: 6,
    fontSize: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: BRAND_COLORS.tealDeep,
    color: '#ffffff',
    fontSize: 8,
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  signatureBox: {
    borderWidth: 1,
    borderColor: BRAND_COLORS.sand,
    borderRadius: 6,
    padding: 10,
  },
  signatureRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 16 },
  signatureLine: { flex: 1, borderBottomWidth: 1, borderBottomColor: BRAND_COLORS.ink, height: 26 },
  signatureLineNarrow: { width: 90, borderBottomWidth: 1, borderBottomColor: BRAND_COLORS.ink, height: 26 },
  signatureCaption: { fontSize: 7.5, color: BRAND_COLORS.inkSoft, marginTop: 3 },
  subjectTeacherRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5, paddingHorizontal: 2 },
  subjectTeacherLabel: { fontSize: 7.5, color: BRAND_COLORS.inkSoft, textTransform: 'uppercase', letterSpacing: 0.3 },
  subjectTeacherLine: { flex: 1, maxWidth: 220, borderBottomWidth: 1, borderBottomColor: BRAND_COLORS.sand, height: 12 },
  subjectTeacherName: { fontSize: 9, fontWeight: 700 },
  // Typed-in text sits where a blank hand-written line used to -- same slot, just filled in rather
  // than left for a printed copy to be signed by hand.
  filledNameLine: { flex: 1, fontSize: 11, fontWeight: 700, paddingBottom: 4 },
  signatureImage: { width: 140, height: 40, objectFit: 'contain' },
  principalBox: {
    borderWidth: 1,
    borderColor: BRAND_COLORS.orange,
    backgroundColor: '#fff8ef',
    borderRadius: 6,
    padding: 12,
    marginTop: 14,
  },
  principalName: { fontFamily: 'Telex', fontSize: 13, color: BRAND_COLORS.tealDeep },
  principalTitle: { fontSize: 8, color: BRAND_COLORS.inkSoft, marginTop: 1 },
});

function SocialTable({ profile }: { profile: LearningProfileData }) {
  // SOCIAL_CRITERIA's keys are camelCase (the form/API convention) -- mapped here from the
  // snake_case DB columns this component actually receives, same as any other DB-row-to-app-shape
  // mapping in this codebase.
  const values: Record<SocialCriterionKey, SocialRating | null> = {
    positiveAttitude: profile.positive_attitude,
    worksWellIndependently: profile.works_well_independently,
    respectsRightsOfOthers: profile.respects_rights_of_others,
    showsInitiativeEnthusiasm: profile.shows_initiative_enthusiasm,
    respectsClassSchoolRules: profile.respects_class_school_rules,
    helpsEncouragesOthers: profile.helps_encourages_others,
  };
  return (
    <View style={{ borderWidth: 1, borderColor: BRAND_COLORS.sand, borderRadius: 6, overflow: 'hidden' }}>
      <View style={[styles.row]}>
        <Text style={[styles.tableHeader, { flex: 1 }]}>Social Development & Commitment to Learning</Text>
        <Text style={[styles.tableHeader, { width: 90, textAlign: 'center' }]}>Rating</Text>
      </View>
      {SOCIAL_CRITERIA.map((item, i) => (
        <View key={item.key} style={[styles.row, { backgroundColor: i % 2 === 0 ? '#ffffff' : '#faf7f0' }]}>
          <Text style={[styles.tableCell, { flex: 1 }]}>{item.label}</Text>
          <Text style={[styles.tableCell, { width: 90, textAlign: 'center', fontWeight: 700 }]}>
            {values[item.key] ? SOCIAL_RATING_LABELS[values[item.key]!] : '—'}
          </Text>
        </View>
      ))}
    </View>
  );
}

function ScaleLegend() {
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={styles.sectionTitle}>Achievement Scale</Text>
      <View style={{ borderWidth: 1, borderColor: BRAND_COLORS.sand, borderRadius: 6, overflow: 'hidden' }}>
        {ACHIEVEMENT_SCALE.map((item, i) => (
          <View key={item.value} style={[styles.row, { backgroundColor: i % 2 === 0 ? '#ffffff' : '#faf7f0' }]}>
            <Text style={[styles.tableCell, { width: 90, fontWeight: 700 }]}>{item.label} ({item.letter})</Text>
            <Text style={[styles.tableCell, { flex: 1 }]}>{item.description}</Text>
          </View>
        ))}
      </View>
      <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Effort Scale</Text>
      <View style={{ borderWidth: 1, borderColor: BRAND_COLORS.sand, borderRadius: 6, overflow: 'hidden' }}>
        {EFFORT_SCALE.map((item, i) => (
          <View key={item.value} style={[styles.row, { backgroundColor: i % 2 === 0 ? '#ffffff' : '#faf7f0' }]}>
            <Text style={[styles.tableCell, { width: 90, fontWeight: 700 }]}>{item.label}</Text>
            <Text style={[styles.tableCell, { flex: 1 }]}>{item.description}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function SignatureSection({ profile }: { profile: LearningProfileData }) {
  return (
    <View wrap={false}>
      <Text style={styles.sectionTitle}>Signatures</Text>

      <View style={styles.signatureBox}>
        <Text style={styles.infoLabel}>Homeroom Teacher</Text>
        <View style={styles.signatureRow}>
          <View style={{ flex: 1 }}>
            {profile.homeroom_teacher_name ? (
              <Text style={styles.filledNameLine}>{profile.homeroom_teacher_name}</Text>
            ) : (
              <View style={styles.signatureLine} />
            )}
            <Text style={styles.signatureCaption}>Name</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.signatureLine} />
            <Text style={styles.signatureCaption}>Signature</Text>
          </View>
          <View>
            <View style={styles.signatureLineNarrow} />
            <Text style={styles.signatureCaption}>Date</Text>
          </View>
        </View>
      </View>

      <View style={styles.principalBox}>
        <Text style={styles.infoLabel}>Approved by</Text>
        {/* profile.principal_name falls back to the original hardcoded name for reports approved
            before this feature existed, which have no stored principal_name of their own. */}
        <Text style={styles.principalName}>{profile.principal_name || 'Ms Indhira Dewi'}</Text>
        <Text style={styles.principalTitle}>Principal, Selong Bay School</Text>
        <View style={styles.signatureRow}>
          <View style={{ flex: 1 }}>
            {profile.principal_signature_data_url ? (
              <Image src={profile.principal_signature_data_url} style={styles.signatureImage} />
            ) : (
              <View style={styles.signatureLine} />
            )}
            <Text style={styles.signatureCaption}>Signature</Text>
          </View>
          <View>
            <View style={styles.signatureLineNarrow} />
            <Text style={styles.signatureCaption}>Date</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function Header({ subtitle }: { subtitle: string }) {
  return (
    <View style={styles.header} fixed>
      <Image src={LOGO_PNG_BUFFER} style={styles.logo} />
      <View style={styles.headerRight}>
        <Text style={styles.scriptTitle}>Term Report</Text>
        <Text style={styles.subTitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function Footer() {
  return (
    <View style={styles.footer} fixed>
      <Text>www.selongbayschool.com</Text>
      <Text>+62 813-5974-095</Text>
      <Text>hello@selongbayschool.com</Text>
    </View>
  );
}

export function LearningProfileDocument({
  childFullName,
  profile,
  subjects,
}: {
  childFullName: string;
  profile: LearningProfileData;
  subjects: LearningProfileSubjectData[];
}) {
  const bySubjectArea = new Map<string, LearningProfileSubjectData[]>();
  for (const s of subjects) {
    const list = bySubjectArea.get(s.subject_area) ?? [];
    list.push(s);
    bySubjectArea.set(s.subject_area, list);
  }

  return (
    <Document title={`${childFullName} - ${profile.term_label} Report`}>
      <Page size="A4" style={styles.page}>
        <Header subtitle={`${profile.grade_label || ''} · ${profile.term_label}`} />
        <View style={styles.body}>
          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Student Name</Text>
            <Text style={styles.infoValue}>{childFullName}</Text>
          </View>

          {profile.general_comment && (
            <>
              <Text style={styles.sectionTitle}>General Comment</Text>
              <View style={styles.commentBox}>
                <Text>{profile.general_comment}</Text>
              </View>
            </>
          )}

          <Text style={styles.sectionTitle}>Attendance</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={[styles.infoBox, { flex: 1 }]}>
              <Text style={styles.infoLabel}>Whole days absent</Text>
              <Text style={styles.infoValue}>{profile.whole_days_absent || '—'}</Text>
            </View>
            <View style={[styles.infoBox, { flex: 1 }]}>
              <Text style={styles.infoLabel}>Partial days absent</Text>
              <Text style={styles.infoValue}>{profile.partial_days_absent || '—'}</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Social Development</Text>
          <SocialTable profile={profile} />

          {profile.extra_activities && (
            <>
              <Text style={styles.sectionTitle}>Extra Activities</Text>
              <View style={styles.infoBox}>
                <Text>{profile.extra_activities}</Text>
              </View>
            </>
          )}

          <SignatureSection profile={profile} />
        </View>
        <Footer />
      </Page>

      {subjects.length > 0 && (
        <Page size="A4" style={styles.page} wrap>
          <Header subtitle={`${profile.grade_label || ''} · ${profile.term_label}`} />
          <View style={styles.body}>
            {Array.from(bySubjectArea.entries()).map(([area, rows]) => (
              <View key={area} wrap={false} style={{ marginBottom: 14 }}>
                {rows.map((row, i) => (
                  <View key={i} style={{ marginBottom: 6 }}>
                    <View style={styles.subjectHeader}>
                      <Text>{row.sub_subject ? `${area} — ${row.sub_subject}` : area}</Text>
                      <Text>
                        {row.achievement ? ACHIEVEMENT_SCALE.find((a) => a.value === row.achievement)?.label : '—'}
                        {row.effort ? ` · Effort: ${EFFORT_SCALE.find((e) => e.value === row.effort)?.label}` : ''}
                      </Text>
                    </View>
                    {row.teacher_comment && (
                      <View style={[styles.commentBox, { marginTop: 6 }]}>
                        <Text>{row.teacher_comment}</Text>
                      </View>
                    )}
                    <View style={styles.subjectTeacherRow}>
                      <Text style={styles.subjectTeacherLabel}>Teacher</Text>
                      {row.teacher_name ? (
                        <Text style={styles.subjectTeacherName}>{row.teacher_name}</Text>
                      ) : (
                        <View style={styles.subjectTeacherLine} />
                      )}
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
          <Footer />
        </Page>
      )}

      <Page size="A4" style={styles.page}>
        <Header subtitle={`${profile.grade_label || ''} · ${profile.term_label}`} />
        <View style={styles.body}>
          <Text style={styles.sectionTitle}>Understanding This Report</Text>
          <Text style={{ lineHeight: 1.5 }}>
            Selong Bay School combines the Cambridge International Curriculum and the Australian Curriculum,
            guided by Inquiry-Based Learning. Standards-referenced assessment compares your child&apos;s
            performance to a set of standards, not to other students.
          </Text>
          <ScaleLegend />
        </View>
        <Footer />
      </Page>
    </Document>
  );
}
