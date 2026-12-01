import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
const db=new DatabaseSync(fileURLToPath(new URL('../data/diffra.sqlite',import.meta.url)),{readOnly:true});
console.log(db.prepare("SELECT count(*) AS n FROM jobs WHERE status='running'").get()?.n??0);db.close();
