import { redirect } from "next/navigation";

/** D4: 입금·출금은 내 자산으로 이동. 기존 입출금 탭 URL은 내 자산으로 보냄 */
export default function TransferPage() {
  redirect("/product/assets");
}
