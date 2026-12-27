(() => {
  const target = new URL(document.querySelector('link[rel="canonical"]').href);
  target.hash = location.hash;
  location.replace(target.href);
})();
