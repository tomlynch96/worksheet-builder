import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE = 'The Worksheet Project'
const HOME = `Free science worksheets for UK teachers | ${SITE}`

// Browser-tab title for each page, by the first part of its address
const TITLES: Record<string, string> = {
  onboarding: 'Log in or sign up',
  editor: 'Worksheet editor',
  exam: 'Exam builder',
  gallery: 'My worksheets',
  profile: 'Your profile',
  insights: 'Insights',
  booklet: 'Booklet',
  oak: 'Oak lessons',
  library: 'Worksheet library',
  share: 'Shared worksheet',
  admin: 'Admin',
  'follow-ups': 'Follow ups',
  'paper-physics': 'Paper Physics: an A Level physics workbook',
  books: 'Books',
  schemes: 'Schemes of work',
  quiz: 'Follow-up quiz',
  mark: 'Marking',
}

export function PageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    const title = TITLES[pathname.split('/')[1]]
    document.title = title ? `${title} | ${SITE}` : HOME
  }, [pathname])
  return null
}
