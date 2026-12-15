import {cartoons} from '@/lib/data/cartoons';
import {CartoonDetail} from '@/components/cartoon';
export default function CartoonPage(){return <CartoonDetail cartoon={cartoons[0]}/>}
