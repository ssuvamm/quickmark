'use client'

import { useAppStore } from '@/lib/store'
import { format } from 'date-fns'
import { CalendarIcon, Menu, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { MobileSidebar } from '@/components/app-sidebar'
import { cn } from '@/lib/utils'

export function AppNavbar() {
  const { selectedDate, setSelectedDate, sidebarOpen, setSidebarOpen, filters, setFilters, activePage } =
    useAppStore()

  return (
    <>
      <MobileSidebar />
      <header className="sticky top-0 z-30 glass-nav">
        <div className="flex items-center justify-between h-16 px-4 lg:px-6">
          {/* Left: Mobile menu + Title */}
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <div>
              <h2 className="text-lg font-semibold capitalize">{activePage}</h2>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {format(selectedDate, 'EEEE, MMMM d, yyyy')}
              </p>
            </div>
          </div>

          {/* Right: Date picker + Search */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                className="pl-9 w-48 lg:w-56"
                value={filters.search}
                onChange={(e) => setFilters({ search: e.target.value })}
              />
            </div>

            {/* Date Picker */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'justify-start text-left font-normal gap-2'
                  )}
                >
                  <CalendarIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {format(selectedDate, 'MMM dd, yyyy')}
                  </span>
                  <span className="sm:hidden">
                    {format(selectedDate, 'MMM dd')}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </header>
    </>
  )
}
