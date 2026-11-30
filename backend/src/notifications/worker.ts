import {createApp} from '../bootstrap';
import {NotificationsService} from './notifications.service';
async function main(){
  const app=await createApp(true);await app.init();
  try{const service=app.get(NotificationsService);let processed=0;for(let i=0;i<25;i++){const result=await service.dispatchOne();if(!result.processed)break;processed++;}console.log(JSON.stringify({processed}));}
  finally{await app.close();}
}
main().catch(()=>{console.error('Notification worker failed; inspect the protected delivery queue');process.exitCode=1;});
