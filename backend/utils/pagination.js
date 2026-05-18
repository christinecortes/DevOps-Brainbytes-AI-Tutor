// BUILD PAGINATION DATA
const buildPagination = (
  page,
  limit
) => {

  const currentPage =
    parseInt(page) || 1;

  const currentLimit =
    parseInt(limit) || 20;

  const skip =
    (currentPage - 1) *
    currentLimit;

  return {
    page: currentPage,
    limit: currentLimit,
    skip
  };
};


module.exports = buildPagination;