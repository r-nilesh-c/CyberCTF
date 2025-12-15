import { useAuth } from '../hooks/useAuth'
import { useFilteredProblems } from '../hooks/useProblems'
import { useErrorHandler } from '../hooks/useErrorHandler'
import ProblemCard from '../components/Problems/ProblemCard'
import FilterBar from '../components/Problems/FilterBar'
import { SkeletonCard } from '../components/Loading/LoadingSkeleton'
import './ProblemsPage.css'

const ProblemsPage = () => {
  const { user } = useAuth()
  const { handleError } = useErrorHandler()
  const {
    problems,
    loading,
    error,
    filters,
    updateFilters,
    clearFilters,
    categories,
    difficulties
  } = useFilteredProblems()

  // Handle errors
  if (error) {
    handleError(new Error(error), { action: 'load problems' })
  }

  if (loading) {
    return (
      <div className="problems-page">
        <div className="problems-header">
          <h1 className="page-title">CTF Problems</h1>
          <p className="page-subtitle">Challenge yourself with our cybersecurity problems</p>
          <div className="user-welcome">
            Welcome back, <span className="user-email">{user?.email}</span>
          </div>
        </div>
        
        <div className="problems-grid">
          {Array.from({ length: 6 }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-container">
        <div className="error-icon">⚠️</div>
        <h3>Error Loading Problems</h3>
        <p>{error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="retry-button"
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className="problems-page">
      <div className="problems-header">
        <h1 className="page-title">CTF Problems</h1>
        <p className="page-subtitle">Challenge yourself with our cybersecurity problems</p>
        <div className="user-welcome">
          Welcome back, <span className="user-email">{user?.email}</span>
        </div>
      </div>

      {categories.length > 0 || difficulties.length > 0 ? (
        <FilterBar
          categories={categories}
          difficulties={difficulties}
          filters={filters}
          onFilterChange={updateFilters}
          onClearFilters={clearFilters}
          problemCount={problems.length}
        />
      ) : null}
      
      {problems.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎯</div>
          <h3>
            {filters.category || filters.difficulty 
              ? 'No problems match your filters' 
              : 'No problems available yet'
            }
          </h3>
          <p>
            {filters.category || filters.difficulty
              ? 'Try adjusting your filters to see more problems.'
              : 'Problems will be loaded here once they are added to the database.'
            }
          </p>
          {(filters.category || filters.difficulty) && (
            <button onClick={clearFilters} className="clear-filters-button">
              Clear Filters
            </button>
          )}
          {!filters.category && !filters.difficulty && (
            <p className="empty-hint">Check back soon for exciting challenges!</p>
          )}
        </div>
      ) : (
        <div className="problems-grid">
          {problems.map(problem => (
            <ProblemCard key={problem.id} problem={problem} />
          ))}
        </div>
      )}
    </div>
  )
}

export default ProblemsPage