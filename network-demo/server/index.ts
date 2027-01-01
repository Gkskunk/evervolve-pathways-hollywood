import { pilot } from "./pilot";

const port = Number(process.env.PORT || 34173);
pilot().listen(port,"127.0.0.1",()=>console.log("Pathways demo: http://127.0.0.1:" + port));
