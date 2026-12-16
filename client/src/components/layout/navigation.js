import {
  Award, BarChart3, BookOpen, Bot, Briefcase, Building2, CalendarDays, ClipboardCheck, Compass, FileText, FolderKanban, GraduationCap, Handshake,
  HeartPulse, Home, Layers, LineChart, MessagesSquare, Mic, Newspaper, School, Settings, Star, Tags, Target, UserCircle, Users,
} from 'lucide-react';

/**
 * Sidebars stay short; related features live in "hubs". A hub is a row of tabs shown on top of every page that
 * belongs to it, so a student can move between e.g. Resume → Interview → Learning path without hunting.
 */

/** Sidebar, grouped. `match` = path prefixes that keep the item highlighted (all pages of its hub). */
export const NAV_SECTIONS = {
  student: [
    {
      items: [
        { to: '/app', label: 'Home', icon: Home, end: true },
        { to: '/app/roadmap', label: 'Roadmap', icon: Compass },
      ],
    },
    {
      title: 'Grow',
      items: [
        { to: '/app/opportunities', label: 'Opportunities', icon: Briefcase, match: ['/app/opportunities', '/challenges', '/industry-pulse', '/organizations'] },
        { to: '/career', label: 'Career tools', icon: Target, match: ['/career', '/resume', '/learning', '/interview', '/performance', '/admission', '/academic', '/ai-agents'] },
        { to: '/app/tests', label: 'Tests', icon: ClipboardCheck },
      ],
    },
    {
      title: 'Build',
      items: [{ to: '/projects', label: 'Projects & portfolio', icon: FolderKanban, match: ['/projects', '/submissions', '/reviews', '/portfolios', '/tags'] }],
    },
    {
      title: 'Support',
      items: [
        { to: '/app/connect', label: 'Connect', icon: MessagesSquare, badge: 'messages' },
        { to: '/app/wellness', label: 'Wellness', icon: HeartPulse },
        { to: '/app/profile', label: 'Profile', icon: UserCircle },
      ],
    },
  ],
  mentor: [
    {
      items: [
        { to: '/mentor', label: 'Home', icon: Home, end: true },
        { to: '/mentor/students', label: 'Students', icon: GraduationCap },
        { to: '/mentor/messages', label: 'Messages', icon: MessagesSquare, badge: 'messages' },
        { to: '/mentor/sessions', label: 'Sessions', icon: CalendarDays },
      ],
    },
    {
      title: 'Work',
      items: [
        { to: '/mentor/opportunities', label: 'Opportunities', icon: Briefcase, match: ['/mentor/opportunities', '/challenges', '/industry-pulse', '/organizations'] },
        { to: '/projects', label: 'Projects & reviews', icon: FolderKanban, match: ['/projects', '/submissions', '/reviews', '/portfolios', '/tags', '/performance', '/academic', '/ai-agents'] },
        { to: '/mentor/profile', label: 'Profile', icon: UserCircle },
      ],
    },
  ],
  admin: [
    {
      items: [
        { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
        { to: '/admin/students', label: 'Students', icon: GraduationCap },
        { to: '/admin/mentors', label: 'Mentors', icon: Users },
        { to: '/admin/content', label: 'Content', icon: Layers },
        { to: '/admin/sessions', label: 'Sessions', icon: CalendarDays },
        { to: '/admin/tests', label: 'Tests', icon: ClipboardCheck },
      ],
    },
    {
      title: 'Industry & AI',
      items: [
        { to: '/organizations', label: 'Industry', icon: Handshake, match: ['/organizations', '/challenges', '/projects', '/submissions', '/reviews', '/industry-pulse', '/portfolios', '/tags'] },
        { to: '/ai-agents', label: 'AI & insights', icon: Bot, match: ['/ai-agents', '/performance', '/academic', '/admission'] },
        { to: '/admin/system', label: 'System', icon: Settings },
      ],
    },
  ],
  organization: [
    {
      items: [
        { to: '/organizations', label: 'Home', icon: Home, end: true },
        { to: '/challenges', label: 'Challenges', icon: Handshake, match: ['/challenges'] },
        { to: '/projects', label: 'Projects', icon: FolderKanban, match: ['/projects', '/submissions', '/reviews'] },
        { to: '/industry-pulse', label: 'Industry pulse', icon: Newspaper, match: ['/industry-pulse'] },
        { to: '/portfolios', label: 'Student showcase', icon: Star, match: ['/portfolios'] },
        { to: '/organizations/account', label: 'Account', icon: UserCircle },
      ],
    },
  ],
};

/** Flat list (used by the command palette). */
export const NAV_BY_ROLE = Object.fromEntries(Object.entries(NAV_SECTIONS).map(([role, sections]) => [role, sections.flatMap((s) => s.items)]));

export const PROFILE_PATH = { student: '/app/profile', mentor: '/mentor/profile', admin: '/admin/profile', organization: '/organizations/account' };
export const HOME_PATH = { student: '/app', mentor: '/mentor', admin: '/admin', organization: '/organizations' };

/** Tab rows. First matching hub (for the user's role) wins; the longest matching tab prefix is the active one. */
export const HUBS = [
  {
    id: 'student-opportunities', title: 'Opportunities', roles: ['student'],
    tabs: [
      { to: '/app/opportunities', label: 'Jobs & internships', icon: Briefcase },
      { to: '/challenges', label: 'Industry challenges', icon: Handshake },
      { to: '/challenges/my-applications', label: 'My challenge applications', icon: ClipboardCheck },
      { to: '/industry-pulse', label: 'Industry pulse', icon: Newspaper },
      { to: '/organizations', label: 'Partner organisations', icon: Building2 },
    ],
  },
  {
    id: 'student-tools', title: 'Career tools', roles: ['student'],
    tabs: [
      { to: '/career', label: 'Career match', icon: Target },
      { to: '/resume', label: 'Resume analyzer', icon: FileText },
      { to: '/learning', label: 'Learning path', icon: BookOpen },
      { to: '/interview', label: 'Interview practice', icon: Mic },
      { to: '/performance', label: 'Performance', icon: LineChart },
      { to: '/admission', label: 'Admissions', icon: School },
      { to: '/admission/chat', label: 'Admission assistant', icon: Bot },
      { to: '/academic', label: 'Academic profile', icon: GraduationCap },
      { to: '/ai-agents', label: 'AI agents', icon: Bot },
    ],
  },
  {
    id: 'student-build', title: 'Projects & portfolio', roles: ['student'],
    tabs: [
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/submissions', label: 'Submissions', icon: ClipboardCheck },
      { to: '/reviews', label: 'Mentor reviews', icon: Star },
      { to: '/portfolios/mine', label: 'My portfolio', icon: Award },
      { to: '/portfolios/skill-evidence', label: 'Skill evidence', icon: Target },
      { to: '/portfolios', label: 'Showcase', icon: Users },
      { to: '/tags', label: 'Skills & tags', icon: Tags },
    ],
  },
  {
    id: 'mentor-opportunities', title: 'Opportunities', roles: ['mentor'],
    tabs: [
      { to: '/mentor/opportunities', label: 'Post & manage', icon: Briefcase },
      { to: '/challenges', label: 'Industry challenges', icon: Handshake },
      { to: '/industry-pulse', label: 'Industry pulse', icon: Newspaper },
      { to: '/organizations', label: 'Partner organisations', icon: Building2 },
    ],
  },
  {
    id: 'mentor-work', title: 'Projects & reviews', roles: ['mentor'],
    tabs: [
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/submissions', label: 'Submissions', icon: ClipboardCheck },
      { to: '/reviews', label: 'Reviews', icon: Star },
      { to: '/portfolios', label: 'Portfolios', icon: Award },
      { to: '/tags', label: 'Skills & tags', icon: Tags },
      { to: '/performance', label: 'Performance', icon: LineChart },
      { to: '/academic', label: 'Academic', icon: GraduationCap },
      { to: '/ai-agents', label: 'AI agents', icon: Bot },
    ],
  },
  {
    id: 'admin-industry', title: 'Industry', roles: ['admin'],
    tabs: [
      { to: '/organizations', label: 'Organisations', icon: Building2 },
      { to: '/organizations/verification', label: 'Verification queue', icon: ClipboardCheck },
      { to: '/challenges', label: 'Challenges', icon: Handshake },
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/submissions', label: 'Submissions', icon: ClipboardCheck },
      { to: '/reviews', label: 'Reviews', icon: Star },
      { to: '/industry-pulse', label: 'Industry pulse', icon: Newspaper },
      { to: '/industry-pulse/moderation', label: 'Pulse moderation', icon: ClipboardCheck },
      { to: '/portfolios', label: 'Portfolios', icon: Award },
      { to: '/tags', label: 'Skills & tags', icon: Tags },
    ],
  },
  {
    id: 'admin-ai', title: 'AI & insights', roles: ['admin'],
    tabs: [
      { to: '/ai-agents', label: 'AI agents', icon: Bot },
      { to: '/performance', label: 'Performance', icon: LineChart },
      { to: '/academic', label: 'Academic', icon: GraduationCap },
      { to: '/admission/manage', label: 'Admission content', icon: School },
    ],
  },
  {
    id: 'org', title: 'Partner workspace', roles: ['organization'],
    tabs: [
      { to: '/organizations', label: 'My organisation', icon: Building2 },
      { to: '/challenges', label: 'Challenges', icon: Handshake },
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/submissions', label: 'Submissions', icon: ClipboardCheck },
      { to: '/reviews', label: 'Reviews', icon: Star },
      { to: '/industry-pulse', label: 'Industry pulse', icon: Newspaper },
      { to: '/portfolios', label: 'Student showcase', icon: Award },
    ],
  },
];

const under = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);

/** The hub (and active tab) for this role + path, or null when the page is not part of a hub. */
export function hubFor(role, pathname) {
  for (const hub of HUBS) {
    if (!hub.roles.includes(role)) continue;
    const hits = hub.tabs.filter((t) => under(pathname, t.to));
    if (hits.length) {
      const active = hits.reduce((best, t) => (t.to.length > best.to.length ? t : best));
      return { hub, active };
    }
  }
  return null;
}

/** Is this sidebar item the current section? */
export const isSectionActive = (item, pathname) => (item.match ? item.match.some((m) => under(pathname, m)) : false);
