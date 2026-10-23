const LaporanModel = require('../models/laporanModel');
const { successResponse, errorResponse } = require('../utils/response');

const DashboardController = {
  async summary(req, res, next) {
    try {
      const lostResult = await LaporanModel.findAllWithFilters({
        jenis_laporan: 'hilang',
        page: 1,
        limit: 1,
      });
      const foundResult = await LaporanModel.findAllWithFilters({
        jenis_laporan: 'ditemukan',
        page: 1,
        limit: 1,
      });
      const userId = req.user?.id_user;
      let myCount = 0;
      if (userId) {
        const myResult = await LaporanModel.findAllWithFilters({
          id_user: userId,
          page: 1,
          limit: 1,
        });
        myCount = myResult.pagination.total;
      }
      return successResponse(res, 'Dashboard summary retrieved.', {
        lostCount: lostResult.pagination.total,
        foundCount: foundResult.pagination.total,
        myCount,
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = DashboardController;
