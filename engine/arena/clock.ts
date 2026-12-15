import {duration} from './timeline';
export type Speed=0.5|1|2|4;
export class PlaybackClock {
 private cursor=0;
 private accumulator=0;
 private previous:number|null=null;
 constructor(private readonly limit=duration){}
 seek(ms:number){this.cursor=Math.max(0,Math.min(this.limit,Number.isFinite(ms)?ms:0));this.accumulator=0;this.previous=null}
 tick(timestamp:number,speed:Speed,loop:boolean){if(this.previous===null){this.previous=timestamp;return this.cursor}const dt=Math.min(100,Math.max(0,timestamp-this.previous));this.previous=timestamp;this.accumulator+=dt*speed;const step=1000/60;while(this.accumulator>=step){this.cursor+=step;this.accumulator-=step}if(this.cursor>=this.limit){if(loop)this.cursor%=this.limit;else this.cursor=this.limit}return this.cursor}
 pause(){this.previous=null;this.accumulator=0}
 get time(){return this.cursor}
}
