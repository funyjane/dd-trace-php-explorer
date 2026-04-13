interface Section {
  id: string;
  title: string;
}

interface SidebarProps {
  sections: Section[];
  activeSection: string;
}

function Sidebar({ sections, activeSection }: SidebarProps) {
  return (
    <aside className="hidden lg:block fixed left-0 top-14 w-56 h-[calc(100vh-3.5rem)] overflow-y-auto bg-gray-900 border-r border-gray-800 py-4">
      <nav className="flex flex-col gap-0.5 px-2">
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className={`block px-3 py-2 rounded-r-md text-sm transition-colors border-l-2 ${
              activeSection === section.id
                ? "border-l-dd-purple bg-dd-purple/10 text-gray-100 font-medium"
                : "border-l-transparent text-gray-500 hover:text-gray-300 hover:bg-gray-800/50"
            }`}
          >
            {section.title}
          </a>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
