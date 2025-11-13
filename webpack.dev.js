const path = require("path");
const common = require("./webpack.common.js");
const { merge } = require("webpack-merge");

module.exports = merge(common, {
  mode: "development",

  //  PENTING: MENGHAPUS ATURAN CSS DARI SINI 
  // Aturan ini kemungkinan konflik dengan aturan di webpack.common.js.
  // Untuk mode development, pastikan aturan 'style-loader' + 'css-loader'
  // HANYA ada di webpack.common.js.
  // Jika Anda ingin mengedit rules yang sudah ada di common, Anda bisa menggunakan
  // teknik 'merge' lanjutan, tapi menghapus yang ini adalah perbaikan tercepat.

  // module: {
  //   rules: [
  //     {
  //       test: /.css$/,
  //       use: [
  //         'style-loader',
  //         'css-loader',
  //       ],
  //     },
  //   ],
  // },

  devServer: {
    static: path.resolve(__dirname, "dist"),
    port: 9003,
    client: {
      overlay: {
        errors: true,
        warnings: true,
      },
    },
  },
});