import { ActionGetResponse, ActionPostRequest, ACTIONS_CORS_HEADERS, createPostResponse } from "@solana/actions";
import { Connection, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { Voting } from '@/../anchor/target/types/voting'
import { BN, Program } from "@coral-xyz/anchor";

import IDL from '../../../../anchor/target/idl/voting.json';

export const OPTIONS = GET;

export async function GET(request: Request) {
  console.log(":::::::::::::::::::::::::::::::::::::::::")
  const actionMetadata: ActionGetResponse = {
    icon: "https://imgs.search.brave.com/wlG31DcbZEaiu8oJI9B2PNTogA1KpkvjIBiG2vLssFo/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9tZWRp/YS5pc3RvY2twaG90/by5jb20vaWQvODY3/MzUzNTQwL3Bob3Rv/L2NvbGxhZ2Utb2Yt/dHJhdmVsbC1pbWFn/ZXMtdHJhdmVsLWJh/Y2tncm91bmQuanBn/P3M9NjEyeDYxMiZ3/PTAmaz0yMCZjPTh4/SERuVnl5RFdvS0Zi/OEV6QU5kTTc1MTBy/bEI2X3lBNDMwSHIt/MklZZFU9",
    title: "Vote for your favourite travel destination",
    description: "Vote between mountains, beach or city",
    label: "Vote",
    links: {
      actions: [
        {
          type: "transaction",
          label: "Vote for Mountains",
          href: "/api/vote?destination=mountains",
        },
        {
          type: "transaction",
          label: "Vote for Beach",
          href: "/api/vote?destination=beach",
        },
        {
          type: "transaction",
          label: "Vote for City",
          href: "/api/vote?destination=city",
        }
      ]
    }
  };
  console.log("XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX")
  return Response.json(actionMetadata, { headers: ACTIONS_CORS_HEADERS});
}


export async function POST(request: Request) {
  console.log("-----------------------------------", request)
  const url = new URL(request.url);
  const destination = url.searchParams.get("destination");
  console.log("11111111111111111111111", destination)

  if( destination !== "mountains" && destination !== "beach" && destination !== "city") {
    return new Response("Invalid destination", { status: 400, headers: ACTIONS_CORS_HEADERS });
  }

  const connection = new Connection("http://127.0.0.1:8899", "confirmed");
  console.log("22222222222222222222222222", connection)
  const program: Program<Voting> = new Program(IDL,  {connection})
  console.log("33333333333333333333333333333", program)
  const body: ActionPostRequest = await request.json();
  console.log("4444444444444444444444444444444444444", body)
  let voter;
  
  try {
    voter = new PublicKey(body.account); 
  } catch (error) {
    console.error("Error processing vote:", error);
    return new Response("Error processing vote", { status: 500, headers: ACTIONS_CORS_HEADERS });
  }

  const pollId = new BN(1); // or whatever poll_id you use throughout
  const pollSeed = pollId.toArrayLike(Buffer, 'le', 8);

  const [pollPda] = PublicKey.findProgramAddressSync(
    [pollSeed],
    program.programId
  );

  const [candidatePda] = PublicKey.findProgramAddressSync(
    [pollSeed, Buffer.from(destination)],
    program.programId
  )

  const instruction = program.methods
    .vote(destination, pollId)
    .accounts({
      signer: voter,
      poll: pollPda,
      candidate: candidatePda,
      systemProgram: SystemProgram.programId,
    })
    .instruction();

  const blockhash = await connection.getLatestBlockhash();
  const transaction = new Transaction({
    feePayer: voter,
    blockhash: blockhash.blockhash,
    lastValidBlockHeight: blockhash.lastValidBlockHeight,
  })
  .add(await instruction);

  const response = await createPostResponse({
    fields: {
      type: "transaction",
      transaction: transaction
    }
  })

  return Response.json(response, { headers: ACTIONS_CORS_HEADERS});
}


//https://dial.to/?action=solana-action:http://localhost:3000/api/vote [In chrome, not brave]