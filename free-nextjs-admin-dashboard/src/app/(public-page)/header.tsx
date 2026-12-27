import UserDropdown from '@/app/(public-page)/components/UserDropdown';
import Link from 'next/link';
const menuItems = [
  {
    label: 'Home',
    href: '/',
  },
  {
    label: 'Flashcard',
    href: '/flashcard',
  },
  {
    label: 'Trắc nghiệm',
    href: '/quiz',
  },
  {
    label: 'Làm đề thi',
    href: '/exam',
  },
  {
    label: 'Lịch sử thi',
    href: '/exam/history',
  },
  {
    label: 'Dịch câu',
    href: '/sentence',
  },
  {
    label: 'Ôn tập',
    href: '/practice',
  },
];

function Header() { 
  return (
    <div className='flex flex-wrap justify-center gap-x-4 gap-y-2 items-center pl-3 pr-16 text-sm sm:text-base py-4 sticky top-0 z-50 bg-white border-gray-200 dark:border-gray-800 dark:bg-gray-900 lg:border-b'>
         {menuItems.map((item) => (
            <Link key={item.href} href={item.href} className='hover:text-brand-500 sm:mx-2'>
                {item.label}
            </Link>
         ))}
         <div className='absolute right-0 top-[50%] translate-y-[-50%]'>
          <UserDropdown />
         </div>
    </div>
  )
}

export default Header;


