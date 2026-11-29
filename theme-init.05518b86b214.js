try {
  var savedPortfolioTheme = localStorage.getItem('yazid-portfolio-theme');
  if (savedPortfolioTheme === 'clair' || savedPortfolioTheme === 'sombre') document.documentElement.dataset.theme = savedPortfolioTheme;
} catch (_) {}
