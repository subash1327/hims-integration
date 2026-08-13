const { app } = require("./app");
const { config } = require("./config");

app.listen(config.port, () => {
  console.log(
    `HIMS integration listening on http://localhost:${config.port} (${config.mode} mode)`
  );
});
