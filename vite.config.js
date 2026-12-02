import {defineConfig,loadEnv} from 'vite';
import {resolve} from 'node:path';
import {gameAssets} from './scripts/game-assets-plugin.mjs';
import {localAcademyApi} from './scripts/local-api-plugin.mjs';
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'SUPABASE_');for(const key of ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY'])if(!process.env[key]&&env[key])process.env[key]=env[key];return {plugins:[gameAssets(),localAcademyApi()],build:{copyPublicDir:false,target:'es2022',rollupOptions:{input:{index:resolve('index.html'),arcana:resolve('arcana.html'),arcana2d:resolve('arcana2d.html')}}}};});
