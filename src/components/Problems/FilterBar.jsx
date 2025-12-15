import './FilterBar.css'

const FilterBar = ({ 
  categories, 
  difficulties, 
  filters, 
  onFilterChange, 
  onClearFilters,
  problemCount 
}) => {
  const handleCategoryChange = (e) => {
    onFilterChange({ category: e.target.value })
  }

  const handleDifficultyChange = (e) => {
    onFilterChange({ difficulty: e.target.value })
  }

  const hasActiveFilters = filters.category || filters.difficulty

  return (
    <div className="filter-bar">
      <div className="filter-controls">
        <div className="filter-group">
          <label htmlFor="category-filter" className="filter-label">
            Category:
          </label>
          <select
            id="category-filter"
            value={filters.category}
            onChange={handleCategoryChange}
            className="filter-select"
          >
            <option value="">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="difficulty-filter" className="filter-label">
            Difficulty:
          </label>
          <select
            id="difficulty-filter"
            value={filters.difficulty}
            onChange={handleDifficultyChange}
            className="filter-select"
          >
            <option value="">All Difficulties</option>
            {difficulties.map(difficulty => (
              <option key={difficulty} value={difficulty}>
                {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="clear-filters-btn"
            title="Clear all filters"
          >
            Clear Filters
          </button>
        )}
      </div>

      <div className="filter-results">
        <span className="problem-count">
          {problemCount} problem{problemCount !== 1 ? 's' : ''} found
        </span>
        {hasActiveFilters && (
          <div className="active-filters">
            {filters.category && (
              <span className="active-filter">
                Category: {filters.category}
              </span>
            )}
            {filters.difficulty && (
              <span className="active-filter">
                Difficulty: {filters.difficulty}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default FilterBar