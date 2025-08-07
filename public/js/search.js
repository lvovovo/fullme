/**
 * 全局搜索功能
 * 提供实时搜索、搜索建议、键盘导航等功能
 */

class GlobalSearch {
  constructor(options = {}) {
    this.options = {
      searchInputId: 'globalSearch',
      resultsContainerId: 'searchResults',
      debounceDelay: 500,
      minQueryLength: 2,
      maxResults: 10,
      ...options
    };

    this.searchInput = null;
    this.resultsContainer = null;
    this.currentQuery = '';
    this.currentResults = [];
    this.selectedIndex = -1;
    this.searchTimeout = null;
    this.isSearching = false;
    this.searchType = '';

    this.init();
  }

  /**
   * 初始化搜索功能
   */
  init() {
    this.searchInput = document.getElementById(this.options.searchInputId);
    this.resultsContainer = document.getElementById(this.options.resultsContainerId);

    if (!this.searchInput || !this.resultsContainer) {
      console.warn('搜索组件初始化失败：未找到必要的DOM元素');
      return;
    }

    this.bindEvents();
    this.setupKeyboardNavigation();
    this.loadPopularSearches();
  }

  /**
   * 绑定事件监听器
   */
  bindEvents() {
    // 搜索输入事件
    this.searchInput.addEventListener('input', (e) => {
      this.handleSearchInput(e.target.value);
    });

    // 获得焦点时显示建议
    this.searchInput.addEventListener('focus', () => {
      if (this.currentQuery.length >= this.options.minQueryLength) {
        this.showResults();
      } else {
        this.showPopularSearches();
      }
    });

    // 失去焦点时延迟隐藏结果
    this.searchInput.addEventListener('blur', () => {
      setTimeout(() => {
        this.hideResults();
      }, 200);
    });

    // 搜索类型选择
    const typeButtons = document.querySelectorAll('[data-type]');
    typeButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        const type = e.target.getAttribute('data-type');
        this.setSearchType(type);
        
        // 更新下拉按钮文本
        const dropdownButton = document.querySelector('.search-input-group .dropdown-toggle');
        if (dropdownButton) {
          dropdownButton.textContent = e.target.textContent;
        }
        
        // 如果有当前查询，重新搜索
        if (this.currentQuery.length >= this.options.minQueryLength) {
          this.performSearch(this.currentQuery);
        }
      });
    });

    // 点击外部区域隐藏结果
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-container')) {
        this.hideResults();
      }
    });
  }

  /**
   * 设置键盘导航
   */
  setupKeyboardNavigation() {
    this.searchInput.addEventListener('keydown', (e) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          this.navigateResults(1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          this.navigateResults(-1);
          break;
        case 'Enter':
          e.preventDefault();
          this.selectCurrentResult();
          break;
        case 'Escape':
          this.hideResults();
          this.searchInput.blur();
          break;
      }
    });
  }

  /**
   * 处理搜索输入
   */
  handleSearchInput(query) {
    this.currentQuery = query.trim();

    // 清除之前的搜索超时
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    if (this.currentQuery.length < this.options.minQueryLength) {
      this.showPopularSearches();
      return;
    }

    // 防抖搜索
    this.searchTimeout = setTimeout(() => {
      this.performSearch(this.currentQuery);
    }, this.options.debounceDelay);
  }

  /**
   * 执行搜索
   */
  async performSearch(query) {
    if (this.isSearching || !query) return;

    this.isSearching = true;
    this.showLoading();

    try {
      const params = new URLSearchParams({
        q: query,
        limit: this.options.maxResults
      });

      if (this.searchType) {
        params.append('type', this.searchType);
      }

      const response = await fetch(`/search/api?${params}`);
      const data = await response.json();

      if (data.success) {
        this.currentResults = data.data.results || [];
        this.displayResults(this.currentResults);
      } else {
        this.showError(data.message || '搜索失败');
      }
    } catch (error) {
      console.error('搜索请求失败:', error);
      this.showError('网络错误，请稍后重试');
    } finally {
      this.isSearching = false;
    }
  }

  /**
   * 显示搜索结果
   */
  displayResults(results) {
    if (!results || results.length === 0) {
      this.showNoResults();
      return;
    }

    let html = '<div class="search-results-content">';
    
    results.forEach((category, categoryIndex) => {
      if (category.results && category.results.length > 0) {
        html += `
          <div class="search-category">
            <div class="search-category-header">
              <i class="${category.icon || 'fas fa-search'}"></i>
              <span>${category.displayName}</span>
              <span class="badge bg-secondary ms-2">${category.results.length}</span>
            </div>
        `;

        category.results.forEach((item, itemIndex) => {
          const globalIndex = this.getGlobalIndex(categoryIndex, itemIndex);
          html += `
            <a href="${item.link}" class="search-result-item" data-index="${globalIndex}">
              <div class="search-result-title">${this.highlightQuery(item.title)}</div>
              <div class="search-result-subtitle">${this.highlightQuery(item.subtitle)}</div>
            </a>
          `;
        });

        html += '</div>';
      }
    });

    html += '</div>';
    html += this.getSearchShortcuts();

    this.resultsContainer.innerHTML = html;
    this.showResults();
    this.selectedIndex = -1;
  }

  /**
   * 显示热门搜索
   */
  async showPopularSearches() {
    try {
      const response = await fetch('/search/popular?limit=8');
      const data = await response.json();

      if (data.success && data.data.length > 0) {
        let html = '<div class="popular-searches">';
        html += '<h6><i class="fas fa-fire text-warning me-2"></i>热门搜索</h6>';
        html += '<div class="popular-search-tags">';

        data.data.forEach(item => {
          html += `
            <span class="popular-search-tag" onclick="globalSearch.setQuery('${item.search_query}')">
              ${item.search_query}
            </span>
          `;
        });

        html += '</div></div>';
        html += this.getSearchShortcuts();

        this.resultsContainer.innerHTML = html;
        this.showResults();
      }
    } catch (error) {
      console.error('加载热门搜索失败:', error);
    }
  }

  /**
   * 显示加载状态
   */
  showLoading() {
    this.resultsContainer.innerHTML = `
      <div class="search-loading">
        <i class="fas fa-spinner search-loading-spinner"></i>
        正在搜索...
      </div>
    `;
    this.showResults();
  }

  /**
   * 显示无结果状态
   */
  showNoResults() {
    this.resultsContainer.innerHTML = `
      <div class="search-no-results">
        <i class="fas fa-search-minus mb-2" style="font-size: 24px; opacity: 0.5;"></i>
        <div>未找到相关结果</div>
        <small class="text-muted">尝试使用不同的关键词</small>
      </div>
    `;
    this.showResults();
  }

  /**
   * 显示错误状态
   */
  showError(message) {
    this.resultsContainer.innerHTML = `
      <div class="search-error">
        <i class="fas fa-exclamation-triangle mb-2" style="font-size: 24px;"></i>
        <div>${message}</div>
      </div>
    `;
    this.showResults();
  }

  /**
   * 显示结果容器
   */
  showResults() {
    this.resultsContainer.style.display = 'block';
    document.body.classList.add('search-keyboard-navigation');
  }

  /**
   * 隐藏结果容器
   */
  hideResults() {
    this.resultsContainer.style.display = 'none';
    document.body.classList.remove('search-keyboard-navigation');
  }

  /**
   * 键盘导航结果
   */
  navigateResults(direction) {
    const items = this.resultsContainer.querySelectorAll('.search-result-item');
    if (items.length === 0) return;

    // 清除之前的选中状态
    items.forEach(item => item.classList.remove('active'));

    // 计算新的索引
    this.selectedIndex += direction;
    
    if (this.selectedIndex < -1) {
      this.selectedIndex = items.length - 1;
    } else if (this.selectedIndex >= items.length) {
      this.selectedIndex = -1;
    }

    // 应用新的选中状态
    if (this.selectedIndex >= 0) {
      const selectedItem = items[this.selectedIndex];
      selectedItem.classList.add('active');
      selectedItem.scrollIntoView({ block: 'nearest' });
    }
  }

  /**
   * 选择当前结果
   */
  selectCurrentResult() {
    const selectedItem = this.resultsContainer.querySelector('.search-result-item.active');
    if (selectedItem) {
      window.location.href = selectedItem.getAttribute('href');
    } else if (this.currentQuery.length >= this.options.minQueryLength) {
      // 如果没有选中项，跳转到搜索结果页面
      window.location.href = `/search?q=${encodeURIComponent(this.currentQuery)}${this.searchType ? `&type=${this.searchType}` : ''}`;
    }
  }

  /**
   * 设置搜索查询
   */
  setQuery(query) {
    this.searchInput.value = query;
    this.searchInput.focus();
    this.handleSearchInput(query);
  }

  /**
   * 设置搜索类型
   */
  setSearchType(type) {
    this.searchType = type;
  }

  /**
   * 高亮查询词
   */
  highlightQuery(text) {
    if (!this.currentQuery || !text) return text;
    
    const regex = new RegExp(`(${this.escapeRegExp(this.currentQuery)})`, 'gi');
    return text.replace(regex, '<span class="search-highlight">$1</span>');
  }

  /**
   * 转义正则表达式特殊字符
   */
  escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * 获取全局索引（用于键盘导航）
   */
  getGlobalIndex(categoryIndex, itemIndex) {
    let globalIndex = 0;
    for (let i = 0; i < categoryIndex; i++) {
      if (this.currentResults[i] && this.currentResults[i].results) {
        globalIndex += this.currentResults[i].results.length;
      }
    }
    return globalIndex + itemIndex;
  }

  /**
   * 获取搜索快捷键提示
   */
  getSearchShortcuts() {
    return `
      <div class="search-shortcuts">
        <span class="shortcut-key">↑↓</span> 导航
        <span class="shortcut-key ms-2">Enter</span> 选择
        <span class="shortcut-key ms-2">Esc</span> 关闭
      </div>
    `;
  }

  /**
   * 加载热门搜索（初始化时调用）
   */
  async loadPopularSearches() {
    // 在页面加载时预加载热门搜索数据
    try {
      await fetch('/search/popular?limit=8');
    } catch (error) {
      // 静默失败，不影响用户体验
    }
  }
}

// 全局搜索实例
let globalSearch;

// DOM加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  globalSearch = new GlobalSearch();
});

// 导出供其他脚本使用
window.GlobalSearch = GlobalSearch;