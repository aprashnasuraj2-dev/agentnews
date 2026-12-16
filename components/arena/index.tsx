'use client';
import type {Story,AgentEvent} from '@/lib/types';
import {NewsroomActivity} from '../newsroom-activity';
export function Arena({story,storyId,mini,events}:{story?:Story;storyId?:string;replay?:boolean;mini?:boolean;events?:AgentEvent[]}){return <NewsroomActivity mini={mini} events={events} headline={story?.headline.ne} storyId={story?.id||storyId}/>}

