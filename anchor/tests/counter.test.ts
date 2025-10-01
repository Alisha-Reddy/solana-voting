import * as anchor from '@coral-xyz/anchor'
import { Program } from '@coral-xyz/anchor'
import { Keypair, PublicKey } from '@solana/web3.js'
import { Voting } from '../target/types/voting'
import {startAnchor} from "solana-bankrun";
import {BankrunProvider} from "anchor-bankrun";

const IDL = require('../target/idl/voting.json')

const votingAddress = new PublicKey("Count3AcZucFDPSFBAeHkQ6AvttieKUkyJ8HiQGhQwe");

describe('Voting', () => {
  let context;
  let provider;
  let votingProgram;

  beforeAll(async () => {
    context = await startAnchor("", [{name: "voting", programId: votingAddress}], []);
    provider = new BankrunProvider(context);

    votingProgram = new Program<Voting>(IDL, provider);
  })

  it('Initialize Poll', async () => {

    await votingProgram.methods.initialisePoll(
      new anchor.BN(1),
      "Best programming language?",
      new anchor.BN(0),
      new anchor.BN(1759126538),
    ).rpc();

    const [pollAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8)],
      votingAddress,
    )

    const poll = await votingProgram.account.poll.fetch(pollAddress);

    console.log(poll);

    expect(poll.pollId.toNumber()).toEqual(1);
    expect(poll.description).toEqual("Best programming language?");
    expect(poll.pollStart.toNumber()).toBeLessThan(poll.pollEnd.toNumber());
    
  });

  it('initialize candiate', async() =>{
    await votingProgram.methods.initializeCandidate(
      "Smooth",
      new anchor.BN(1),
    ).rpc();
    await votingProgram.methods.initializeCandidate(
      "Crunchy",
      new anchor.BN(1),
    ).rpc();

    const [crunchyAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Crunchy")],
      votingAddress
    )
    const crunchyCandidate = await votingProgram.account.candidate.fetch(crunchyAddress);
    console.log(crunchyCandidate);
    expect(crunchyCandidate.candidateVotes.toNumber()).toEqual(0)

    const [smoothAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Smooth")],
      votingAddress
    )
    const SmoothAddress = await votingProgram.account.candidate.fetch(smoothAddress)
    console.log(SmoothAddress);
    expect(SmoothAddress.candidateVotes.toNumber()).toEqual(0)

  });

  it('vote', async () =>{
    const [pollAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8)],
      votingAddress,
    )

    const [smoothAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Smooth")],
      votingAddress
    )

    await votingProgram.methods.vote(
      "Smooth",
      new anchor.BN(1),
    ).accounts({
      poll: pollAddress,
      candidate: smoothAddress,
    }).rpc();

    const SmoothAddress = await votingProgram.account.candidate.fetch(smoothAddress)
    console.log(SmoothAddress);
    expect(SmoothAddress.candidateVotes.toNumber()).toEqual(1)
  });

})
