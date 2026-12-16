import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { GuestOnly, MessagesRedirect, RequireAuth } from '../components/common/RouteGuards';
import { RouteProgress } from '../components/common/SiteChrome';
import { PageLoader } from '../components/ui';

// Code-split every page so the first load stays small.
// After a redeploy the old page's JS chunks no longer exist. Reload once to pick up the new build instead of showing an error.
const page = (loader, name) =>
  lazy(() =>
    loader()
      .then((m) => ({ default: m[name] }))
      .catch((err) => {
        try {
          if (Date.now() - Number(sessionStorage.getItem('cs-chunk-reload') || 0) > 60000) {
            sessionStorage.setItem('cs-chunk-reload', String(Date.now()));
            window.location.reload();
            return new Promise(() => {});
          }
        } catch {
          /* storage unavailable: fall through to the error boundary */
        }
        throw err;
      }),
  );

const Home = page(() => import('../pages/public/Home'), 'Home');
const RoadmapLibrary = page(() => import('../pages/public/RoadmapLibrary'), 'RoadmapLibrary');
const PublicRoadmap = page(() => import('../pages/public/PublicRoadmap'), 'PublicRoadmap');
const Faq = page(() => import('../pages/public/Faq'), 'Faq');
const Solution = page(() => import('../pages/public/Solution'), 'default');
const Contact = page(() => import('../pages/public/Contact'), 'Contact');
const Privacy = page(() => import('../pages/public/Legal'), 'Privacy');
const Terms = page(() => import('../pages/public/Legal'), 'Terms');
const Cookies = page(() => import('../pages/public/Legal'), 'CookiePolicy');
const NotFound = page(() => import('../pages/public/NotFound'), 'NotFound');

const Login = page(() => import('../pages/auth/Login'), 'Login');
const Register = page(() => import('../pages/auth/Register'), 'Register');
const MentorApply = page(() => import('../pages/auth/MentorApply'), 'MentorApply');
const ForgotPassword = page(() => import('../pages/auth/TokenPages'), 'ForgotPassword');
const ResetPassword = page(() => import('../pages/auth/TokenPages'), 'ResetPassword');
const VerifyEmail = page(() => import('../pages/auth/TokenPages'), 'VerifyEmail');
const AcceptInvite = page(() => import('../pages/auth/TokenPages'), 'AcceptInvite');
const Unsubscribe = page(() => import('../pages/auth/TokenPages'), 'Unsubscribe');

const StudentHome = page(() => import('../pages/student/StudentHome'), 'StudentHome');
const RoadmapPage = page(() => import('../pages/student/RoadmapPage'), 'RoadmapPage');
const RoadmapDetail = page(() => import('../pages/student/RoadmapDetail'), 'RoadmapDetail');
const StudentOpportunities = page(() => import('../pages/student/StudentOpportunities'), 'StudentOpportunities');
const Connect = page(() => import('../pages/student/Connect'), 'Connect');
const Wellness = page(() => import('../pages/student/Wellness'), 'Wellness');
const StudentProfile = page(() => import('../pages/student/StudentProfile'), 'StudentProfile');

const StudentTests = page(() => import('../pages/student/StudentTests'), 'StudentTests');
const TestAttempt = page(() => import('../pages/student/TestTaker'), 'TestAttempt');
const PracticeRun = page(() => import('../pages/student/TestTaker'), 'PracticeRun');

const MentorHome = page(() => import('../pages/mentor/MentorHome'), 'MentorHome');
const MentorStudents = page(() => import('../pages/mentor/MentorStudents'), 'MentorStudents');
const MentorMessages = page(() => import('../pages/mentor/MentorMessages'), 'MentorMessages');
const MentorProfile = page(() => import('../pages/mentor/MentorProfile'), 'MentorProfile');

const AdminOverview = page(() => import('../pages/admin/AdminOverview'), 'AdminOverview');
const AdminStudents = page(() => import('../pages/admin/AdminStudents'), 'AdminStudents');
const AdminMentors = page(() => import('../pages/admin/AdminMentors'), 'AdminMentors');
const AdminContent = page(() => import('../pages/admin/AdminContent'), 'AdminContent');
const AdminSystem = page(() => import('../pages/admin/AdminSystem'), 'AdminSystem');
const AdminTests = page(() => import('../pages/admin/AdminTests'), 'AdminTests');
const CommunityChat = page(() => import('../pages/admin/CommunityChat'), 'CommunityChat');
const AdminProfile = page(() => import('../pages/admin/AdminProfile'), 'AdminProfile');

const SessionsManager = page(() => import('../pages/shared/SessionsManager'), 'SessionsManager');
const OpportunitiesManager = page(() => import('../pages/shared/OpportunitiesManager'), 'OpportunitiesManager');
const MeetingRoom = page(() => import('../pages/shared/MeetingRoom'), 'MeetingRoom');

/* ---------- Industry collaboration ---------- */
const OrganizationDashboard = page(() => import('../pages/organization/OrganizationDashboard'), 'OrganizationDashboard');
const OrganizationCreate = page(() => import('../pages/organization/OrganizationCreate'), 'OrganizationCreate');
const OrganizationDetail = page(() => import('../pages/organization/OrganizationDetail'), 'OrganizationDetail');
const OrganizationMembers = page(() => import('../pages/organization/OrganizationMembers'), 'OrganizationMembers');
const AdmissionManage = page(() => import('../pages/admission/AdmissionManage'), 'AdmissionManage');
const OrganizationVerificationQueue = page(() => import('../pages/organization/OrganizationVerificationQueue'), 'OrganizationVerificationQueue');
const OrganizationVerification = page(() => import('../pages/organization/OrganizationVerification'), 'OrganizationVerification');

const ChallengeList = page(() => import('../pages/challenges/ChallengeList'), 'ChallengeList');
const ChallengeDetail = page(() => import('../pages/challenges/ChallengeDetail'), 'ChallengeDetail');
const ChallengeCreate = page(() => import('../pages/challenges/ChallengeCreate'), 'ChallengeCreate');
const ChallengeApplications = page(() => import('../pages/challenges/ChallengeApplications'), 'ChallengeApplications');
const MyChallengeApplications = page(() => import('../pages/challenges/MyChallengeApplications'), 'MyChallengeApplications');

const ProjectList = page(() => import('../pages/projects/ProjectList'), 'ProjectList');
const ProjectDetail = page(() => import('../pages/projects/ProjectDetail'), 'ProjectDetail');
const ProjectCreate = page(() => import('../pages/projects/ProjectCreate'), 'ProjectCreate');

const SubmissionList = page(() => import('../pages/submissions/SubmissionList'), 'SubmissionList');
const SubmissionCreate = page(() => import('../pages/submissions/SubmissionCreate'), 'SubmissionCreate');
const SubmissionReview = page(() => import('../pages/submissions/SubmissionReview'), 'SubmissionReview');

const ReviewList = page(() => import('../pages/reviews/ReviewList'), 'ReviewList');
const ReviewCreate = page(() => import('../pages/reviews/ReviewCreate'), 'ReviewCreate');

const PortfolioList = page(() => import('../pages/portfolios/PortfolioList'), 'PortfolioList');
const PortfolioDetail = page(() => import('../pages/portfolios/PortfolioDetail'), 'PortfolioDetail');
const PortfolioCreate = page(() => import('../pages/portfolios/PortfolioCreate'), 'PortfolioCreate');
const PortfolioMine = page(() => import('../pages/portfolios/PortfolioMine'), 'PortfolioMine');
const PortfolioPublic = page(() => import('../pages/portfolios/PortfolioPublic'), 'PortfolioPublic');
const SkillEvidenceList = page(() => import('../pages/portfolios/SkillEvidenceList'), 'SkillEvidenceList');

const IndustryPulse = page(() => import('../pages/industry-pulse/IndustryPulse'), 'IndustryPulse');
const IndustryPulseDetail = page(() => import('../pages/industry-pulse/IndustryPulseDetail'), 'IndustryPulseDetail');
const IndustryPulseCreate = page(() => import('../pages/industry-pulse/IndustryPulseCreate'), 'IndustryPulseCreate');
const IndustryPulseModeration = page(() => import('../pages/industry-pulse/IndustryPulseModeration'), 'IndustryPulseModeration');

const TagList = page(() => import('../pages/tags/TagList'), 'TagList');

/* ---------- SVC Tech AI Buildathon modules ---------- */
const AdmissionChat = page(() => import('../pages/admission/AdmissionChat'), 'AdmissionChat');
const Institutions = page(() => import('../pages/admission/Institutions'), 'Institutions');
const Programmes = page(() => import('../pages/admission/Programmes'), 'Programmes');
const MyApplications = page(() => import('../pages/admission/MyApplications'), 'MyApplications');

const AcademicProfile = page(() => import('../pages/academic/AcademicProfile'), 'AcademicProfile');

const PerformancePredict = page(() => import('../pages/performance/PerformancePredict'), 'PerformancePredict');

const ResumeAnalyzer = page(() => import('../pages/resume/ResumeAnalyzer'), 'ResumeAnalyzer');

const CareerRecommend = page(() => import('../pages/career/CareerRecommend'), 'CareerRecommend');

const LearningPath = page(() => import('../pages/learning/LearningPath'), 'LearningPath');

const InterviewSession = page(() => import('../pages/interview/InterviewSession'), 'InterviewSession');

/* ---------- ECC AI Agent Orchestration ---------- */
const AIAgentDashboard = page(() => import('../pages/ai-agents/AIAgentDashboard'), 'AIAgentDashboard');

const Lazy = ({ children }) => (
  <Suspense
    fallback={
      <>
        <RouteProgress />
        <PageLoader />
      </>
    }
  >
    {children}
  </Suspense>
);

export function AppRoutes() {
  return (
    <Lazy>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="roadmaps" element={<RoadmapLibrary />} />
          <Route path="roadmaps/:slug" element={<PublicRoadmap />} />
          <Route path="faq" element={<Faq />} />
          <Route path="solution" element={<Solution />} />
          <Route path="contact" element={<Contact />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          <Route path="cookies" element={<Cookies />} />
          <Route path="unsubscribe/:token" element={<Unsubscribe />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="mentor-apply" element={<GuestOnly><MentorApply /></GuestOnly>} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password/:token" element={<ResetPassword />} />
        <Route path="verify-email/:token" element={<VerifyEmail />} />
        <Route path="accept-invite/:token" element={<AcceptInvite />} />
        <Route path="messages" element={<RequireAuth><MessagesRedirect /></RequireAuth>} />

        <Route path="app" element={<RequireAuth roles={['student']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<StudentHome />} />
          <Route path="roadmap" element={<RoadmapPage />} />
          <Route path="roadmap/:slug" element={<RoadmapDetail />} />
          <Route path="opportunities" element={<StudentOpportunities />} />
          <Route path="tests" element={<StudentTests />} />
          <Route path="tests/attempt/:id" element={<TestAttempt />} />
          <Route path="tests/practice/:id" element={<PracticeRun />} />
          <Route path="connect" element={<Connect />} />
          <Route path="wellness" element={<Wellness />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="*" element={<NotFound inApp />} />
        </Route>

        <Route path="mentor" element={<RequireAuth roles={['mentor']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<MentorHome />} />
          <Route path="students" element={<MentorStudents />} />
          <Route path="messages" element={<MentorMessages />} />
          <Route path="sessions" element={<SessionsManager />} />
          <Route path="opportunities" element={<OpportunitiesManager />} />
          <Route path="profile" element={<MentorProfile />} />
          <Route path="*" element={<NotFound inApp />} />
        </Route>

        <Route path="admin" element={<RequireAuth roles={['admin']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<AdminOverview />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="mentors" element={<AdminMentors />} />
          <Route path="content" element={<AdminContent />} />
          <Route path="sessions" element={<SessionsManager />} />
          <Route path="tests" element={<AdminTests />} />
          <Route path="communities/:id" element={<CommunityChat />} />
          <Route path="system" element={<AdminSystem />} />
          <Route path="profile" element={<AdminProfile />} />
          <Route path="*" element={<NotFound inApp />} />
        </Route>

        <Route path="meet/:id" element={<RequireAuth><MeetingRoom /></RequireAuth>} />

        {/* ---------- Industry collaboration ---------- */}
        <Route path="organizations" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<OrganizationDashboard />} />
          <Route path="create" element={<RequireAuth roles={['organization', 'admin']}><OrganizationCreate /></RequireAuth>} />
          <Route path="verification" element={<RequireAuth roles={['admin']}><OrganizationVerificationQueue /></RequireAuth>} />
          <Route path="account" element={<RequireAuth roles={['organization']}><AdminProfile /></RequireAuth>} />
          <Route path=":id" element={<OrganizationDetail />} />
          <Route path=":id/members" element={<RequireAuth roles={['organization', 'admin']}><OrganizationMembers /></RequireAuth>} />
          <Route path=":id/verification" element={<RequireAuth roles={['organization', 'admin']}><OrganizationVerification /></RequireAuth>} />
        </Route>

        <Route path="challenges" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<ChallengeList />} />
          <Route path="create" element={<RequireAuth roles={['organization', 'admin']}><ChallengeCreate /></RequireAuth>} />
          <Route path=":id" element={<ChallengeDetail />} />
          <Route path=":id/applications" element={<RequireAuth roles={['organization', 'admin']}><ChallengeApplications /></RequireAuth>} />
          <Route path="my-applications" element={<RequireAuth roles={['student']}><MyChallengeApplications /></RequireAuth>} />
        </Route>

        <Route path="projects" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<ProjectList />} />
          <Route path="create" element={<RequireAuth roles={['student']}><ProjectCreate /></RequireAuth>} />
          <Route path=":id" element={<ProjectDetail />} />
        </Route>

        <Route path="submissions" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<SubmissionList />} />
          <Route path="create" element={<RequireAuth roles={['student']}><SubmissionCreate /></RequireAuth>} />
          <Route path="review/:id" element={<RequireAuth roles={['organization', 'mentor', 'admin']}><SubmissionReview /></RequireAuth>} />
        </Route>

        <Route path="reviews" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<ReviewList />} />
          <Route path="create" element={<RequireAuth roles={['mentor', 'organization', 'admin']}><ReviewCreate /></RequireAuth>} />
        </Route>

        <Route path="portfolios" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<PortfolioList />} />
          <Route path="create" element={<RequireAuth roles={['student']}><PortfolioCreate /></RequireAuth>} />
          <Route path="mine" element={<RequireAuth roles={['student']}><PortfolioMine /></RequireAuth>} />
          <Route path=":id" element={<PortfolioDetail />} />
          <Route path="public/:userId" element={<PortfolioPublic />} />
          <Route path="skill-evidence" element={<RequireAuth roles={['student']}><SkillEvidenceList /></RequireAuth>} />
        </Route>

        <Route path="industry-pulse" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<IndustryPulse />} />
          <Route path=":slug" element={<IndustryPulseDetail />} />
          <Route path="create" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><IndustryPulseCreate /></RequireAuth>} />
          <Route path="moderation" element={<RequireAuth roles={['admin']}><IndustryPulseModeration /></RequireAuth>} />
        </Route>

        <Route path="tags" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<TagList />} />
        </Route>

        {/* ---------- SVC Tech AI Buildathon modules ---------- */}
        <Route path="admission" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<Institutions />} />
          <Route path="manage" element={<RequireAuth roles={['admin']}><AdmissionManage /></RequireAuth>} />
          <Route path="chat" element={<AdmissionChat />} />
          <Route path="programmes" element={<Programmes />} />
          <Route path="my-applications" element={<RequireAuth roles={['student']}><MyApplications /></RequireAuth>} />
        </Route>

        <Route path="academic" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<AcademicProfile />} />
          <Route path="profile" element={<AcademicProfile />} />
        </Route>

        <Route path="performance" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<PerformancePredict />} />
          <Route path="predict" element={<PerformancePredict />} />
        </Route>

        <Route path="resume" element={<RequireAuth roles={['student']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<ResumeAnalyzer />} />
          <Route path="analyze" element={<ResumeAnalyzer />} />
        </Route>

        <Route path="career" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<CareerRecommend />} />
          <Route path="recommend" element={<CareerRecommend />} />
        </Route>

        <Route path="learning" element={<RequireAuth roles={['student']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<LearningPath />} />
          <Route path="generate" element={<LearningPath />} />
        </Route>

        <Route path="interview" element={<RequireAuth roles={['student']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<InterviewSession />} />
          <Route path="session" element={<InterviewSession />} />
        </Route>

        <Route path="ai-agents" element={<RequireAuth roles={['student', 'mentor', 'admin', 'organization']}><DashboardLayout /></RequireAuth>}>
          <Route index element={<AIAgentDashboard />} />
        </Route>
      </Routes>
    </Lazy>
  );
}
