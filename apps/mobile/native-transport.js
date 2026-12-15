import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { createTransport, imageURL } from './transport-policy.mjs';
if (!Capacitor.isNativePlatform()) throw new Error('Tregtari360 native transport requires Android or iOS');
Object.defineProperty(window,'T360Native',{value:Object.freeze({request:createTransport(CapacitorHttp),image:imageURL}),writable:false,configurable:false});
